import { useEffect, useState } from 'preact/hooks';
import { useLocation, useRoute } from 'preact-iso';
import {
    useAdminGetOrg,
    useAdminUpdateOrg,
    useCreateOrg,
    useDeleteOrg,
    useAdminListOrgMembers,
} from '@vendidit/auth-client/preact';
import type { Organization } from '@vendidit/auth-client';
import { AdminPage } from '../infra/guards/AdminPage.js';
import { OrgAdminCard } from './OrgAdminCard.js';
import { formatDate } from '../infra/format.js';

/**
 * /admin/organizations/:id — system_admin-only org editor. Doubles as
 * the "create new" page when :id === 'new'.
 *
 * Field set is intentionally the platform-admin superset
 * (`name`, `description`, `website`, `contact_email`, `contact_phone`,
 * address fields, `logo_url`) — the user-self `PUT /orgs/{orgId}`
 * subset is narrower (name + slug only). Going through the admin-pathed
 * endpoints (`adminGetOrg` / `adminUpdateOrg`) means a system_admin who
 * isn't a member of the org can still edit it.
 *
 * Note: `slug` is server-generated from `name` on create and not
 * editable post-hoc — there's no PUT field for it.
 */

interface AdminOrgRecord extends Organization {
    description?: string;
    website?: string;
    contact_email?: string;
    contact_phone?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
    logo_url?: string;
    created_at?: string;
    updated_at?: string;
}

const EMPTY: AdminOrgRecord = {
    id: '',
    slug: '',
    name: '',
    description: '',
    website: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postal_code: '',
    logo_url: '',
};

export function AdminOrganizationEditPage() {
    const route = useRoute();
    const location = useLocation();
    const getOrg = useAdminGetOrg();
    const updateOrg = useAdminUpdateOrg();
    const createOrg = useCreateOrg();
    const deleteOrg = useDeleteOrg();
    const listMembers = useAdminListOrgMembers();

    const isNew = route.params.id === 'new';
    const [org, setOrg] = useState<AdminOrgRecord>(EMPTY);
    const [memberCount, setMemberCount] = useState<number | null>(null);
    const [loaded, setLoaded] = useState(isNew);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [savedFlag, setSavedFlag] = useState(false);

    useEffect(() => {
        if (isNew) {
            setOrg(EMPTY);
            setMemberCount(null);
            setLoaded(true);
            return;
        }
        const id = route.params.id;
        if (!id) return;
        void getOrg.run(id).then((row) => {
            setOrg(row as AdminOrgRecord);
            setLoaded(true);
        });
        void listMembers.run(id).then((members) => {
            setMemberCount(members?.length ?? 0);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [route.params.id, isNew]);

    const update = <K extends keyof AdminOrgRecord>(key: K, value: AdminOrgRecord[K]) => {
        setOrg((prev) => ({ ...prev, [key]: value }));
        setSavedFlag(false);
    };

    const onSave = async () => {
        setSaveError(null);
        try {
            if (isNew) {
                const created = await createOrg.run({
                    name: org.name,
                    ...(org.description ? { description: org.description } : {}),
                    ...(org.website ? { website: org.website } : {}),
                    ...(org.contact_email ? { contact_email: org.contact_email } : {}),
                    ...(org.contact_phone ? { contact_phone: org.contact_phone } : {}),
                    ...(org.address ? { address: org.address } : {}),
                    ...(org.city ? { city: org.city } : {}),
                    ...(org.state ? { state: org.state } : {}),
                    ...(org.country ? { country: org.country } : {}),
                    ...(org.postal_code ? { postal_code: org.postal_code } : {}),
                });
                location.route(`/admin/organizations/${created.id}`);
            } else {
                const updated = await updateOrg.run({
                    orgId: org.id,
                    body: {
                        name: org.name,
                        description: org.description,
                        logo_url: org.logo_url,
                        website: org.website,
                        contact_email: org.contact_email,
                        contact_phone: org.contact_phone,
                        address: org.address,
                        city: org.city,
                        state: org.state,
                        country: org.country,
                        postal_code: org.postal_code,
                    },
                });
                setOrg(updated as AdminOrgRecord);
                setSavedFlag(true);
            }
        } catch (err) {
            setSaveError(err instanceof Error ? err.message : String(err));
        }
    };

    const onDelete = async () => {
        if (!window.confirm(
            `Permanently delete "${org.name}"?\n\nThis removes the org and its membership rows. Users themselves are unaffected. This cannot be undone via the UI.`,
        )) return;
        try {
            await deleteOrg.run(org.id);
            location.route('/admin/organizations');
        } catch (err) {
            setSaveError(err instanceof Error ? err.message : String(err));
        }
    };

    return (
        <AdminPage roles={['system_admin']}>
            <div class="demo-admin-org-edit-page">
                <nav class="demo-breadcrumb">
                    <a href="/admin/organizations">← Organizations</a>
                </nav>

                {getOrg.loading && !loaded && <p>Loading org…</p>}
                {getOrg.error && (
                    <div class="vauth-error" role="alert">{getOrg.error.message}</div>
                )}

                {loaded && (
                    <>
                        <header class="demo-page-header">
                            <h1>{isNew ? 'Create an organization' : org.name}</h1>
                            {!isNew && (
                                <p>
                                    <code>{org.slug}</code>
                                    {memberCount !== null && (
                                        <>
                                            {' · '}
                                            <a href={`/admin/users?organization_id=${encodeURIComponent(org.id)}`}>
                                                {memberCount} member{memberCount === 1 ? '' : 's'} →
                                            </a>
                                        </>
                                    )}
                                    {org.created_at && (
                                        <> · created {formatDate(org.created_at)}</>
                                    )}
                                </p>
                            )}
                        </header>

                        <section class="demo-card">
                            <h2>Identity</h2>
                            <Field label="Name">
                                <input
                                    class="vauth-input"
                                    value={org.name}
                                    onInput={(e) => update('name', (e.target as HTMLInputElement).value)}
                                />
                                {isNew && <p class="demo-hint">Slug is auto-generated from name on create.</p>}
                            </Field>
                            {!isNew && (
                                <Field label="Slug">
                                    <input class="vauth-input" value={org.slug} disabled />
                                    <p class="demo-hint">Slug is immutable after creation.</p>
                                </Field>
                            )}
                            <Field label="Description">
                                <textarea
                                    class="vauth-input"
                                    rows={2}
                                    value={org.description ?? ''}
                                    onInput={(e) => update('description', (e.target as HTMLTextAreaElement).value)}
                                />
                            </Field>
                            <Field label="Logo URL">
                                <input
                                    class="vauth-input"
                                    value={org.logo_url ?? ''}
                                    placeholder="https://…/logo.png"
                                    onInput={(e) => update('logo_url', (e.target as HTMLInputElement).value)}
                                />
                            </Field>
                            <Field label="Website">
                                <input
                                    class="vauth-input"
                                    value={org.website ?? ''}
                                    placeholder="https://example.com"
                                    onInput={(e) => update('website', (e.target as HTMLInputElement).value)}
                                />
                            </Field>
                        </section>

                        {!isNew && <OrgAdminCard orgId={org.id} />}

                        <section class="demo-card">
                            <h2>Contact</h2>
                            <div class="demo-field-row">
                                <Field label="Email">
                                    <input
                                        type="email"
                                        class="vauth-input"
                                        value={org.contact_email ?? ''}
                                        onInput={(e) => update('contact_email', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                                <Field label="Phone">
                                    <input
                                        class="vauth-input"
                                        value={org.contact_phone ?? ''}
                                        onInput={(e) => update('contact_phone', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                            </div>
                        </section>

                        <section class="demo-card">
                            <h2>Address</h2>
                            <Field label="Street">
                                <input
                                    class="vauth-input"
                                    value={org.address ?? ''}
                                    onInput={(e) => update('address', (e.target as HTMLInputElement).value)}
                                />
                            </Field>
                            <div class="demo-field-row">
                                <Field label="City">
                                    <input
                                        class="vauth-input"
                                        value={org.city ?? ''}
                                        onInput={(e) => update('city', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                                <Field label="State / region">
                                    <input
                                        class="vauth-input"
                                        value={org.state ?? ''}
                                        onInput={(e) => update('state', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                            </div>
                            <div class="demo-field-row">
                                <Field label="Country">
                                    <input
                                        class="vauth-input"
                                        value={org.country ?? ''}
                                        onInput={(e) => update('country', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                                <Field label="Postal code">
                                    <input
                                        class="vauth-input"
                                        value={org.postal_code ?? ''}
                                        onInput={(e) => update('postal_code', (e.target as HTMLInputElement).value)}
                                    />
                                </Field>
                            </div>
                        </section>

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
                                disabled={createOrg.loading || updateOrg.loading}
                                onClick={onSave}
                            >
                                {isNew ? 'Create' : 'Save changes'}
                            </button>
                            {!isNew && (
                                <button
                                    type="button"
                                    class="vauth-btn vauth-btn-danger"
                                    disabled={deleteOrg.loading}
                                    onClick={onDelete}
                                >
                                    Delete org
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
