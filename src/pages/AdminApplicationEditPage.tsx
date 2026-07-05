import { useEffect, useState } from 'preact/hooks';
import { useLocation, useRoute } from 'preact-iso';
import {
    useGetApp,
    useCreateApp,
    useUpdateApp,
    useDeleteApp,
    useListUsers,
    useListNamespaces,
    useListAllOrgs,
    useSsoProviders,
} from '@vendidit/auth-client/preact';
import type { AppRecord, NamespaceInfo, Organization } from '@vendidit/auth-client';
import { PoolSearchInput } from '../components/PoolSearchInput.js';
import { PoolChips } from '../components/PoolChips.js';
import { WebhooksEditor } from '../components/WebhooksEditor.js';
import { AdminPage } from '../infra/guards/AdminPage.js';
import { formatDate } from '../infra/format.js';

/**
 * /admin/applications/:id — system_admin-only application detail
 * editor. Doubles as the "register new app" page when :id === 'new'.
 *
 * Editable fields (what the auth-server's PATCH /admin/apps handler
 * accepts): name, description, allowed_redirect_urls, service_codes,
 * auto_grant_on_signup, status, and the user-pool fields
 * (registration_namespace + read_namespaces — migration 017,
 * editable on both create AND edit).
 *
 * Registration-policy columns (allowed_email_domains,
 * allowed_auth_methods, default_organization_id, frontend_url) are
 * settable on CREATE but currently not exposed in the PATCH surface;
 * they're shown read-only on edit. To change them post-creation,
 * delete + recreate (or extend the backend handler — TODO upstream).
 *
 * Toggle behavior — clicking the active/disabled toggle when active
 * opens a confirm dialog; on confirm the app status flips to 'disabled'.
 * Disabling stops fresh /auth/login requests against the app, but
 * outstanding access tokens persist until natural exp (the server
 * doesn't currently revoke them on app-disable — flagged as TODO).
 */

const EMPTY: AppRecord = {
    id: '',
    code: '',
    name: '',
    description: '',
    allowed_redirect_urls: [],
    service_codes: [],
    auto_grant_on_signup: false,
    status: 'active',
    allowed_email_domains: [],
    allowed_auth_methods: [],
    default_organization_id: null,
    frontend_url: null,
    registration_namespace: null,
    registration_namespaces: [],
    read_namespaces: [],
    webhooks: [],
    default_role_code: null,
    linked_app_codes: [],
    created_at: '',
    updated_at: '',
};

export function AdminApplicationEditPage() {
    const route = useRoute();
    const location = useLocation();
    const getApp = useGetApp();
    const createApp = useCreateApp();
    const updateApp = useUpdateApp();
    const deleteApp = useDeleteApp();
    const listUsers = useListUsers();
    // Live-enabled SSO providers on the connected auth-server (lower-cased
    // names, e.g. ['google','apple','facebook','linkedin']). Drives the
    // "valid methods" hint below so it reflects what this deployment actually
    // supports rather than a hard-coded list.
    const { providers: enabledSsoProviders, loading: ssoLoading } = useSsoProviders();
    // Non-SSO methods are always valid values for allowed_auth_methods:
    // `password` (local credentials) and `custom` (generic OAuth2 provider).
    const validAuthMethods = ['password', ...enabledSsoProviders, 'custom'];

    const isNew = route.params.id === 'new';
    const [app, setApp] = useState<AppRecord>(EMPTY);
    const [originalStatus, setOriginalStatus] = useState<string>('active');
    const [loaded, setLoaded] = useState(isNew);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [savedFlag, setSavedFlag] = useState(false);
    // Member count for the "N members →" link. We don't have a
    // dedicated /admin/apps/{id}/members endpoint yet, so we piggyback
    // on /admin/users with appId + pageSize=1 and read the total off
    // the pagination envelope. Null = "not loaded yet", number = ready.
    const [memberCount, setMemberCount] = useState<number | null>(null);
    // Pool catalog for the type-ahead pickers (SDK-cached 60s) + org
    // list for the default-organization dropdown.
    const listNamespaces = useListNamespaces();
    const listAllOrgs = useListAllOrgs();
    const [poolCatalog, setPoolCatalog] = useState<NamespaceInfo[]>([]);
    const [orgs, setOrgs] = useState<Organization[]>([]);

    useEffect(() => {
        void listNamespaces.run({}).then((rows) => setPoolCatalog(rows ?? [])).catch(() => {});
        void listAllOrgs.run().then((rows) => setOrgs(rows ?? [])).catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (isNew) {
            setApp(EMPTY);
            setOriginalStatus('active');
            setLoaded(true);
            setMemberCount(null);
            return;
        }
        const id = route.params.id;
        if (!id) return;
        void getApp.run(id).then((row) => {
            setApp(row);
            setOriginalStatus(row.status);
            setLoaded(true);
        });
        void listUsers.run({ appId: id, page: 1, pageSize: 1 }).then((result) => {
            setMemberCount(result?.total ?? 0);
        }).catch(() => {
            // Server doesn't enforce app_id filtering yet — fall back
            // to "unknown" rather than blocking the page on a
            // nice-to-have count.
            setMemberCount(null);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [route.params.id, isNew]);

    const update = <K extends keyof AppRecord>(key: K, value: AppRecord[K]) => {
        setApp((prev) => ({ ...prev, [key]: value }));
        setSavedFlag(false);
    };

    const toggleStatus = () => {
        const next = app.status === 'active' ? 'disabled' : 'active';
        if (next === 'disabled') {
            const ok = window.confirm(
                `Disable "${app.name}"?\n\nNew logins will be rejected. Existing access tokens stay valid until they expire (typically 15min).`,
            );
            if (!ok) return;
        }
        update('status', next);
    };

    const onSave = async () => {
        setSaveError(null);
        try {
            if (isNew) {
                const created = await createApp.run({
                    code: app.code,
                    name: app.name,
                    description: app.description ?? '',
                    allowed_redirect_urls: app.allowed_redirect_urls,
                    service_codes: app.service_codes.length > 0 ? app.service_codes : undefined,
                    auto_grant_on_signup: app.auto_grant_on_signup,
                    allowed_email_domains: app.allowed_email_domains,
                    allowed_auth_methods: app.allowed_auth_methods,
                    ...(app.default_organization_id ? { default_organization_id: app.default_organization_id } : {}),
                    ...(app.frontend_url ? { frontend_url: app.frontend_url } : {}),
                    // User pools: ONE default pool + other pools. Omit the
                    // default pool when blank (server defaults to "default").
                    ...(app.registration_namespace ? { registration_namespace: app.registration_namespace } : {}),
                    read_namespaces: app.read_namespaces,
                    webhooks: app.webhooks,
                    // Auto-provisioning (§7). Omit the role when blank so the
                    // server keeps its org_member default.
                    ...(app.default_role_code ? { default_role_code: app.default_role_code } : {}),
                    linked_app_codes: app.linked_app_codes,
                    status: app.status,
                });
                location.route(`/admin/applications/${created.id}`);
            } else {
                const updated = await updateApp.run({
                    appId: app.id,
                    body: {
                        name: app.name,
                        description: app.description ?? '',
                        allowed_redirect_urls: app.allowed_redirect_urls,
                        service_codes: app.service_codes,
                        auto_grant_on_signup: app.auto_grant_on_signup,
                        status: app.status,
                        // Registration policy — PATCH-editable. "" clears
                        // frontend_url / default_organization_id to NULL.
                        frontend_url: app.frontend_url ?? '',
                        allowed_email_domains: app.allowed_email_domains,
                        allowed_auth_methods: app.allowed_auth_methods,
                        default_organization_id: app.default_organization_id ?? '',
                        // User pools — editable post-creation. Send the
                        // default pool even when empty (clearing resets to
                        // "default") and ALWAYS clear the legacy plural list
                        // so the singular field is authoritative.
                        registration_namespace: app.registration_namespace ?? '',
                        registration_namespaces: [],
                        read_namespaces: app.read_namespaces,
                        webhooks: app.webhooks,
                        // Auto-provisioning (§7). "" clears default_role_code
                        // back to org_member; non-undefined replaces linked apps.
                        default_role_code: app.default_role_code ?? '',
                        linked_app_codes: app.linked_app_codes,
                    },
                });
                setApp(updated);
                setOriginalStatus(updated.status);
                setSavedFlag(true);
            }
        } catch (err) {
            setSaveError(err instanceof Error ? err.message : String(err));
        }
    };

    const onDelete = async () => {
        if (!window.confirm(
            `Permanently soft-delete "${app.name}"?\n\nThis cannot be undone via the UI. The row is preserved for audit; existing user_apps memberships are NOT revoked.`,
        )) return;
        try {
            await deleteApp.run(app.id);
            location.route('/admin/applications');
        } catch (err) {
            setSaveError(err instanceof Error ? err.message : String(err));
        }
    };

    // Live preview mirroring the server's resolution: ONE default pool
    // (registration_namespace; legacy plural list's first entry wins
    // when present) + the other pools. New users get the default pool
    // as users.namespace and are tagged into every other pool; login
    // matches across all of them.
    const defaultPool =
        (app.registration_namespace?.trim() ||
         app.registration_namespaces.map((s) => s.trim()).find(Boolean) ||
         'default');
    const otherPools = Array.from(new Set(
        app.read_namespaces.map((s) => s.trim()).filter((v) => v && v !== defaultPool),
    ));
    const poolNames = poolCatalog.map((n) => n.namespace);

    return (
        <AdminPage roles={['system_admin']}>

            <div class="demo-admin-app-edit-page">
                <nav class="demo-breadcrumb">
                    <a href="/admin/applications">← Applications</a>
                </nav>

                {getApp.loading && !loaded && <p>Loading app…</p>}
                {getApp.error && (
                    <div class="vauth-error" role="alert">{getApp.error.message}</div>
                )}

                {loaded && (
                    <>
                        <header class="demo-page-header">
                            <h1>{isNew ? 'Register an application' : app.name}</h1>
                            {!isNew && (
                                <p>
                                    <code>{app.code}</code>
                                    {' · '}
                                    <a href={`/admin/users?app_id=${encodeURIComponent(app.id)}`}>
                                        {memberCount !== null
                                            ? `${memberCount} member${memberCount === 1 ? '' : 's'} →`
                                            : 'users in this app →'}
                                    </a>
                                    {app.created_at && (
                                        <> · created {formatDate(app.created_at)}</>
                                    )}
                                </p>
                            )}
                        </header>

                        <section class="demo-card">
                            <h2>Identity</h2>
                            <div class="demo-field-row">
                                <Field label="Code">
                                    <input
                                        class="vauth-input"
                                        value={app.code}
                                        disabled={!isNew}
                                        placeholder="auction-v2"
                                        onInput={(e) => update('code', (e.target as HTMLInputElement).value)}
                                    />
                                    {!isNew && <p class="demo-hint">Immutable.</p>}
                                </Field>
                                <Field label="Name">
                                    <input
                                        class="vauth-input"
                                        value={app.name}
                                        onInput={(e) => update('name', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                            </div>
                            <Field label="Description">
                                <textarea
                                    class="vauth-input"
                                    rows={2}
                                    value={app.description ?? ''}
                                    onInput={(e) => update('description', (e.target as HTMLTextAreaElement).value)}
                                />
                            </Field>
                        </section>

                        <section class="demo-card">
                            <h2>Routing</h2>
                            <Field label="Allowed redirect URLs (one per line)">
                                <textarea
                                    class="vauth-input"
                                    rows={4}
                                    value={app.allowed_redirect_urls.join('\n')}
                                    onInput={(e) => update(
                                        'allowed_redirect_urls',
                                        (e.target as HTMLTextAreaElement).value
                                            .split('\n').map((s) => s.trim()).filter(Boolean),
                                    )}
                                />
                                <p class="demo-hint">Trailing <code>*</code> for prefix-match. Used by SSO callbacks + magic-link links.</p>
                            </Field>
                            <Field label="Service codes (comma-separated)">
                                <input
                                    class="vauth-input"
                                    value={app.service_codes.join(', ')}
                                    onInput={(e) => update(
                                        'service_codes',
                                        (e.target as HTMLInputElement).value
                                            .split(',').map((s) => s.trim()).filter(Boolean),
                                    )}
                                />
                                <p class="demo-hint">Permission catalogs unioned into JWTs minted for this app. Defaults to [code].</p>
                            </Field>
                            <Field label="Frontend URL">
                                <input
                                    class="vauth-input"
                                    value={app.frontend_url ?? ''}
                                    placeholder="https://auction-next.vendidit.com"
                                    onInput={(e) => update('frontend_url', (e.target as HTMLInputElement).value || null)}
                                />
                                <p class="demo-hint">
                                    The app's canonical client origin. Verification, password-reset, magic-link and
                                    invitation <strong>emails link to this origin</strong> — a wrong value strands those
                                    flows for every user, and live clients expecting the old origin can break until
                                    redeployed. Empty = the server's global <code>CLIENT_URL</code> fallback.
                                </p>
                            </Field>
                        </section>

                        <section class="demo-card">
                            <h2>Policy</h2>
                            <Field label="Auto-grant on signup">
                                <label class="demo-toggle">
                                    <input
                                        type="checkbox"
                                        checked={app.auto_grant_on_signup}
                                        onChange={(e) => update('auto_grant_on_signup', (e.target as HTMLInputElement).checked)}
                                    />
                                    <span>{app.auto_grant_on_signup ? 'Enabled' : 'Disabled'}</span>
                                </label>
                                <p class="demo-hint">
                                    App <em>access</em> is a per-user grant (a <code>user_apps</code> row), separate from
                                    identity. When enabled, a user's <strong>first successful login</strong> to this app
                                    creates that grant automatically — anyone who can authenticate gets in. When
                                    disabled, logins are refused until an admin grants access explicitly (on the user's
                                    admin page), which suits invite-only or internal apps. Revoking the grant later
                                    blocks this app only; the user's identity and other apps are untouched.
                                </p>
                            </Field>
                            <div class="demo-field-row">
                                <Field label="Allowed email domains (comma-separated)">
                                    <input
                                        class="vauth-input"
                                        value={app.allowed_email_domains.join(', ')}
                                        placeholder="(any)"
                                        onInput={(e) => update(
                                            'allowed_email_domains',
                                            (e.target as HTMLInputElement).value
                                                .split(',').map((s) => s.trim()).filter(Boolean),
                                        )}
                                    />
                                    <p class="demo-hint">Bare domains, no <code>@</code>. Empty = any.</p>
                                </Field>
                                <Field label="Allowed auth methods (comma-separated)">
                                    <input
                                        class="vauth-input"
                                        value={app.allowed_auth_methods.join(', ')}
                                        placeholder="(any enabled method)"
                                        onInput={(e) => update(
                                            'allowed_auth_methods',
                                            (e.target as HTMLInputElement).value
                                                .split(',').map((s) => s.trim()).filter(Boolean),
                                        )}
                                    />
                                    <p class="demo-hint">
                                        {ssoLoading
                                            ? 'Loading supported methods…'
                                            : <>Valid methods on this server: <code>{validAuthMethods.join(', ')}</code>. Empty = any enabled method.</>}
                                    </p>
                                </Field>
                            </div>
                            <Field label="Default organization">
                                <select
                                    class="vauth-input"
                                    value={app.default_organization_id ?? ''}
                                    onChange={(e) => update('default_organization_id', (e.target as HTMLSelectElement).value || null)}
                                >
                                    <option value="">(none — users register without an org)</option>
                                    {orgs.map((o) => (
                                        <option key={o.id} value={o.id}>{o.name}</option>
                                    ))}
                                </select>
                                <p class="demo-hint">New registrants are auto-added to this org with the <strong>Default role</strong> below (<code>org_member</code> if unset).</p>
                            </Field>
                        </section>

                        <section class="demo-card">
                            <h2>User pools</h2>
                            <p class="demo-hint demo-section-intro">
                                Pools segregate <em>identity</em> — email is unique per pool. New users land in the
                                default pool and are tagged into the other pools; login matches users across all of
                                them. Leave both blank to use the single <code>default</code> pool.
                            </p>
                            <div class="demo-cols-2">
                                <Field label="Default pool (registration)">
                                    <PoolSearchInput
                                        suggestions={poolNames}
                                        excluded={app.registration_namespace ? [app.registration_namespace] : []}
                                        addLabel="Set"
                                        placeholder="default"
                                        onAdd={(name) => update('registration_namespace', name)}
                                    />
                                    <PoolChips
                                        items={[app.registration_namespace || 'default']}
                                        annotate={() => app.registration_namespace ? null : '(fallback)'}
                                        onRemove={() => update('registration_namespace', null)}
                                    />
                                    <p class="demo-hint">
                                        New users registered in this app will be registered to this default pool.
                                        Single pool; empty = <code>default</code>.
                                    </p>
                                </Field>
                                <Field label="Other pools (login)">
                                    <PoolSearchInput
                                        suggestions={poolNames}
                                        excluded={[...app.read_namespaces, defaultPool]}
                                        onAdd={(name) => update('read_namespaces', [...app.read_namespaces, name])}
                                    />
                                    <PoolChips
                                        items={app.read_namespaces}
                                        emptyText="No other pools — only the default pool can log in."
                                        onRemove={(name) => update('read_namespaces', app.read_namespaces.filter((n) => n !== name))}
                                    />
                                    <p class="demo-hint">
                                        Enter other pools to allow those users to login to this app. New users are
                                        also tagged into these pools.
                                    </p>
                                </Field>
                            </div>
                            <p class="demo-hint demo-pools-effective">
                                Effective: default pool → <code>{defaultPool}</code>
                                {otherPools.length > 0 && (
                                    <>
                                        {' '}· other pools (login + tags) →{' '}
                                        {otherPools.map((ns, i) => (
                                            <span key={ns}>{i > 0 ? ', ' : ''}<code>{ns}</code></span>
                                        ))}
                                    </>
                                )}
                            </p>
                            <div class="demo-cols-2">
                                <Field label="Default role">
                                    <input
                                        class="vauth-input"
                                        value={app.default_role_code ?? ''}
                                        placeholder="org_member"
                                        onInput={(e) => update('default_role_code', (e.target as HTMLInputElement).value.trim() || null)}
                                    />
                                    <p class="demo-hint">
                                        Org role granted to auto-provisioned users in the <strong>Default
                                        organization</strong> above. Must be an existing org-scoped role
                                        (e.g. <code>seller</code>, <code>buyer</code>, <code>org_admin</code>,
                                        <code>org_manager</code>, <code>org_member</code>). Requires a default
                                        organization; the server rejects an unknown or platform role. Empty =
                                        <code>org_member</code>.
                                    </p>
                                </Field>
                                <Field label="Linked app codes (comma-separated)">
                                    <input
                                        class="vauth-input"
                                        value={app.linked_app_codes.join(', ')}
                                        placeholder="(none)"
                                        onInput={(e) => update(
                                            'linked_app_codes',
                                            (e.target as HTMLInputElement).value
                                                .split(',').map((s) => s.trim()).filter(Boolean),
                                        )}
                                    />
                                    <p class="demo-hint">
                                        Extra apps whose <code>user_apps</code> membership is also granted when
                                        this app auto-provisions a user. Unknown codes are skipped at
                                        provision time.
                                    </p>
                                </Field>
                            </div>
                        </section>

                        <section class="demo-card">
                            <h2>Webhooks</h2>
                            <p class="demo-hint demo-section-intro">
                                Outbound HTTP hooks the auth-server calls when events fire for this app —
                                currently <code>user.registered</code> (new-user signups). Point them at Slack,
                                n8n, or any service of yours. Saved with the form.
                            </p>
                            <WebhooksEditor
                                webhooks={app.webhooks ?? []}
                                onChange={(webhooks) => update('webhooks', webhooks)}
                            />
                        </section>

                        {!isNew && (
                            <section class="demo-card">
                                <h2>Status</h2>
                                <Field label="App status">
                                    <button
                                        type="button"
                                        class={`vauth-btn vauth-btn-${app.status === 'active' ? 'ghost' : 'primary'}`}
                                        onClick={toggleStatus}
                                    >
                                        {app.status === 'active' ? 'Disable app' : 'Enable app'}
                                    </button>
                                    <span class="demo-status-current">
                                        <span class="demo-badge-status" data-status={app.status}>{app.status}</span>
                                        {app.status !== originalStatus && (
                                            <em> (unsaved)</em>
                                        )}
                                    </span>
                                </Field>
                                <p class="demo-hint">
                                    Disabling rejects new logins for this app. Outstanding access tokens stay valid
                                    until their natural <code>exp</code> (the server doesn't proactively revoke).
                                </p>
                            </section>
                        )}

                        {saveError && (
                            <div class="vauth-error" role="alert">{saveError}</div>
                        )}
                        {savedFlag && (
                            <div class="vauth-success" role="status">Saved.</div>
                        )}

                        <div class="demo-form-actions">
                            <button
                                type="button"
                                class="vauth-btn vauth-btn-primary"
                                disabled={createApp.loading || updateApp.loading}
                                onClick={onSave}
                            >
                                {isNew ? 'Register' : 'Save changes'}
                            </button>
                            {!isNew && (
                                <button
                                    type="button"
                                    class="vauth-btn vauth-btn-danger"
                                    disabled={deleteApp.loading}
                                    onClick={onDelete}
                                >
                                    Delete app
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </AdminPage>
    );
}

function Field({ label, children }: { label: string; children: preact.ComponentChildren }) {
    return (
        <div class="demo-field">
            <label class="demo-field-label">{label}</label>
            <div class="demo-field-input">{children}</div>
        </div>
    );
}
