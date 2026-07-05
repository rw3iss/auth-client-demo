import { useEffect, useState } from 'preact/hooks';
import {
    useListM2MClients,
    useCreateM2MClient,
    useRevokeM2MClient,
} from '@vendidit/auth-client/preact';
import type { M2MClientRecord, CreateM2MClientResponse } from '@vendidit/auth-client';
import { CopyButton } from '../infra/CopyButton.js';
import { formatDate } from '../infra/format.js';

/**
 * "Services" tab of /admin/applications — the auth-server's m2m
 * (machine-credential) registry over `/admin/m2m-clients`.
 *
 * Services are NOT apps: an app is a user-facing login surface
 * issuing USER tokens; a service client is a machine credential
 * (client_id + secret + scopes) minting SERVICE tokens via the
 * OAuth2 client_credentials grant. No FK between the registries —
 * pairing (e.g. app `claimleo` ↔ client `claimleo-svc`) is naming
 * convention only. system_admin ONLY (even super_admin is excluded).
 *
 * Secret lifecycle drives the UX here: the plaintext secret exists in
 * exactly one HTTP response (create). We hold it in component state
 * just long enough for the operator to copy it, and never anywhere
 * else. Lost secret ⇒ rotate (create replacement + revoke old).
 */

interface DraftClient {
    client_id: string;
    name: string;
    description: string;
    scopes: string;            // comma/space separated in the form
    allowed_audiences: string;
}

const EMPTY_DRAFT: DraftClient = {
    client_id: '',
    name: '',
    description: '',
    scopes: '',
    allowed_audiences: '',
};

const splitList = (raw: string): string[] =>
    raw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);

export function AdminServicesTab() {
    const list = useListM2MClients();
    const create = useCreateM2MClient();
    const revoke = useRevokeM2MClient();

    const [clients, setClients] = useState<M2MClientRecord[]>([]);
    const [showCreate, setShowCreate] = useState(false);
    const [draft, setDraft] = useState<DraftClient>(EMPTY_DRAFT);
    const [minted, setMinted] = useState<CreateM2MClientResponse | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const refetch = async () => {
        const result = await list.run();
        setClients(result ?? []);
    };

    useEffect(() => {
        void refetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const update = (key: keyof DraftClient) => (e: Event) =>
        setDraft((d) => ({ ...d, [key]: (e.target as HTMLInputElement).value }));

    const onCreate = async (e: Event) => {
        e.preventDefault();
        setActionError(null);
        try {
            const resp = await create.run({
                client_id: draft.client_id.trim(),
                name: draft.name.trim(),
                ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
                scopes: splitList(draft.scopes),
                allowed_audiences: splitList(draft.allowed_audiences),
            });
            if (resp) {
                setMinted(resp);
                setDraft(EMPTY_DRAFT);
                setShowCreate(false);
                await refetch();
            }
        } catch (err) {
            setActionError(err instanceof Error ? err.message : String(err));
        }
    };

    const onRevoke = async (c: M2MClientRecord) => {
        const ok = window.confirm(
            `Revoke "${c.client_id}"?\n\nNew token grants fail immediately; outstanding service tokens die within their ~15-minute lifetime. The secret cannot be recovered — re-enabling means creating a replacement client.`,
        );
        if (!ok) return;
        setActionError(null);
        try {
            await revoke.run(c.id);
            // Dismiss the secret panel if it belongs to the revoked client.
            if (minted?.client.id === c.id) setMinted(null);
            await refetch();
        } catch (err) {
            setActionError(err instanceof Error ? err.message : String(err));
        }
    };

    return (
        <div class="demo-admin-services-tab">
            <header class="demo-page-header">
                <div class="demo-page-header-row">
                    <div>
                        <h1>Services (m2m clients)</h1>
                        <p>
                            Machine credentials for the OAuth2 <code>client_credentials</code> grant —
                            one backend calling another with a scoped <em>service</em> token.
                            Separate from Applications (user login surfaces); paired only by naming
                            convention, e.g. app <code>claimleo</code> ↔ service <code>claimleo-svc</code>.
                        </p>
                    </div>
                    <button
                        type="button"
                        class="vauth-btn vauth-btn-primary"
                        onClick={() => { setShowCreate((v) => !v); setMinted(null); }}
                    >
                        {showCreate ? 'Cancel' : '+ Register service'}
                    </button>
                </div>
            </header>

            {(list.error || actionError) && (
                <div class="vauth-error" role="alert">{actionError ?? list.error?.message}</div>
            )}

            {minted && (
                <div class="vauth-success demo-minted-secret" role="status">
                    <p>
                        <strong>{minted.client.client_id}</strong> created. This secret is shown{' '}
                        <strong>once</strong> — store it in your secret manager now. The server keeps
                        only a hash and can never re-show it.
                    </p>
                    <div class="demo-minted-secret-row">
                        <code class="demo-minted-secret-value">{minted.client_secret}</code>
                        <CopyButton value={minted.client_secret} label="Copy secret" />
                    </div>
                    <button type="button" class="vauth-btn vauth-btn-ghost" onClick={() => setMinted(null)}>
                        I've stored it — dismiss
                    </button>
                </div>
            )}

            {showCreate && (
                <form class="demo-card" onSubmit={onCreate}>
                    <h2>Register a service client</h2>
                    <div class="demo-field">
                        <label class="demo-field-label">Client id</label>
                        <div class="demo-field-input">
                            <input class="vauth-input" required value={draft.client_id}
                                placeholder="claimleo-svc" onInput={update('client_id')} />
                            <p class="demo-hint">Stable identifier — convention: <code>{'<app>'}-svc</code>.</p>
                        </div>
                    </div>
                    <div class="demo-field">
                        <label class="demo-field-label">Name</label>
                        <div class="demo-field-input">
                            <input class="vauth-input" required value={draft.name}
                                placeholder="ClaimLeo backend" onInput={update('name')} />
                        </div>
                    </div>
                    <div class="demo-field">
                        <label class="demo-field-label">Description</label>
                        <div class="demo-field-input">
                            <input class="vauth-input" value={draft.description}
                                placeholder="What this credential is for" onInput={update('description')} />
                        </div>
                    </div>
                    <div class="demo-field">
                        <label class="demo-field-label">Scopes (comma-separated)</label>
                        <div class="demo-field-input">
                            <input class="vauth-input" value={draft.scopes}
                                placeholder="gsku:publish, gsku:accounts:provision" onInput={update('scopes')} />
                            <p class="demo-hint">
                                <code>resource:action</code> strings the RECEIVING service enforces.
                            </p>
                        </div>
                    </div>
                    <div class="demo-field">
                        <label class="demo-field-label">Allowed audiences (comma-separated)</label>
                        <div class="demo-field-input">
                            <input class="vauth-input" value={draft.allowed_audiences}
                                placeholder="globalsku" onInput={update('allowed_audiences')} />
                            <p class="demo-hint">Advisory — documents which services this credential targets.</p>
                        </div>
                    </div>
                    <div class="demo-form-actions">
                        <button type="submit" class="vauth-btn vauth-btn-primary" disabled={create.loading}>
                            Mint credential
                        </button>
                    </div>
                </form>
            )}

            <div class="vauth-users-table">
                <header class="vauth-users-table-header">
                    <span class="vauth-users-table-count">{clients.length} service clients</span>
                </header>
                <table>
                    <thead>
                        <tr>
                            <th>Client id</th>
                            <th>Name</th>
                            <th>Status</th>
                            <th>Scopes</th>
                            <th>Audiences</th>
                            <th>Last used</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {clients.map((c) => (
                            <tr key={c.id} class="vauth-users-table-row">
                                <td><code>{c.client_id}</code></td>
                                <td>{c.name}</td>
                                <td>
                                    <span class={`vauth-pill vauth-pill-${c.status === 'active' ? 'success' : 'muted'}`}>
                                        {c.status}
                                    </span>
                                </td>
                                <td>{c.scopes.join(', ') || '—'}</td>
                                <td>{c.allowed_audiences.join(', ') || '—'}</td>
                                <td>{c.last_used_at ? formatDate(c.last_used_at) : 'never'}</td>
                                <td>
                                    <button
                                        type="button"
                                        class="vauth-btn vauth-btn-danger vauth-btn-sm"
                                        disabled={revoke.loading}
                                        onClick={() => onRevoke(c)}
                                    >
                                        Revoke
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {clients.length === 0 && !list.loading && (
                            <tr><td colSpan={7} class="vauth-users-table-empty">No service clients registered.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <p class="demo-hint">
                Token grant: <code>POST /oauth/token</code> with{' '}
                <code>grant_type=client_credentials</code> — from backends only, never the browser.
                Receiving services gate routes on <code>token_type=service</code> + scopes
                (e.g. Laravel's <code>vauth.service_only:gsku:publish</code>).
            </p>
        </div>
    );
}
