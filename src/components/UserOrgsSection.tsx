import { useEffect, useState } from 'preact/hooks';
import {
    useAdminGetUserOrganizations,
    useAdminAddOrgMember,
    useAdminRemoveOrgMember,
    useAdminSetOrgMemberRoles,
    useListAllOrgs,
} from '@vendidit/auth-client/preact';
import type { AdminUserOrgMembership, Organization } from '@vendidit/auth-client';

/**
 * UserOrgsSection — system_admin management of a user's organization
 * memberships on the admin user page: current orgs with their
 * organization-scoped role (editable here), remove (confirmed), and an
 * add-to-org dropdown of every org the user isn't already in.
 *
 * Org-scoped roles (org_admin, seller, buyer, …) can only be assigned
 * within an organization — the base-roles picker above rejects them. So
 * this is where you grant a user e.g. the `buyer` role for a given org.
 */

/** The seeded org-scoped roles (server `is_org_role = true`). A member
 *  carries exactly one here per our model — set semantics replace the set
 *  with the chosen role. Custom per-org roles aren't surfaced in the demo. */
const ORG_ROLE_OPTIONS: ReadonlyArray<{ code: string; label: string }> = [
    { code: 'org_admin', label: 'Org Admin' },
    { code: 'org_manager', label: 'Org Manager' },
    { code: 'seller', label: 'Seller' },
    { code: 'buyer', label: 'Buyer' },
    { code: 'org_member', label: 'Org Member' },
];

/**
 * Per-row editor for a member's organization role. Single-select: saving
 * replaces the member's org-role set with the chosen one (the server's
 * `SetMemberRoles` is set-semantics). Owns its own mutation hook so each
 * row saves independently.
 */
function OrgRoleEditor({
    orgId,
    userId,
    currentCode,
    onSaved,
}: {
    orgId: string;
    userId: string;
    currentCode: string;
    onSaved: () => void | Promise<void>;
}) {
    const setRoles = useAdminSetOrgMemberRoles();
    const [code, setCode] = useState(currentCode);
    const [err, setErr] = useState<string | null>(null);
    const dirty = code !== currentCode;

    const save = async () => {
        setErr(null);
        try {
            await setRoles.run({ orgId, userId, roleCodes: code ? [code] : [] });
            await onSaved();
        } catch (e) {
            setErr(e instanceof Error ? e.message : String(e));
        }
    };

    return (
        <div class="demo-add-row" style={{ gap: '8px', alignItems: 'center', margin: 0 }}>
            <select
                class="vauth-input"
                value={code}
                onChange={(e) => setCode((e.target as HTMLSelectElement).value)}
                disabled={setRoles.loading}
            >
                {ORG_ROLE_OPTIONS.map((o) => (
                    <option key={o.code} value={o.code}>
                        {o.label}
                    </option>
                ))}
            </select>
            <button
                type="button"
                class="vauth-btn vauth-btn-secondary vauth-btn-sm"
                disabled={!dirty || setRoles.loading}
                onClick={() => void save()}
            >
                {setRoles.loading ? 'Saving…' : 'Save'}
            </button>
            {err && <span class="vauth-error">{err}</span>}
        </div>
    );
}

export function UserOrgsSection({ userId }: { userId: string }) {
    const getOrgs = useAdminGetUserOrganizations();
    const addMember = useAdminAddOrgMember();
    const removeMember = useAdminRemoveOrgMember();
    const listAllOrgs = useListAllOrgs();

    const [memberships, setMemberships] = useState<AdminUserOrgMembership[]>([]);
    const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
    const [selected, setSelected] = useState('');
    const [error, setError] = useState<string | null>(null);

    const refetch = async () => {
        setMemberships(await getOrgs.run(userId) ?? []);
    };

    useEffect(() => {
        void refetch();
        void listAllOrgs.run().then((rows) => setAllOrgs(rows ?? []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    const memberOrgIds = new Set(memberships.map((m) => m.organization.id));
    const addable = allOrgs.filter((o) => !memberOrgIds.has(o.id));

    const onAdd = async () => {
        if (!selected) return;
        setError(null);
        try {
            await addMember.run({ orgId: selected, userId });
            setSelected('');
            await refetch();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    const onRemove = async (m: AdminUserOrgMembership) => {
        if (!window.confirm(`Remove this user from "${m.organization.name}"?\n\nTheir org-scoped roles in it are lost; identity and other orgs are untouched.`)) return;
        setError(null);
        try {
            await removeMember.run({ orgId: m.organization.id, userId });
            await refetch();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    return (
        <section class="demo-card">
            <h2>Organizations</h2>
            {error && <div class="vauth-error" role="alert">{error}</div>}
            {getOrgs.loading && memberships.length === 0 && <p>Loading…</p>}
            {memberships.length === 0 && !getOrgs.loading && (
                <p class="pool-chips-empty">Not a member of any organization.</p>
            )}
            {memberships.length > 0 && (
                <table class="demo-table">
                    <thead>
                        <tr><th>Organization</th><th>Organization role</th><th>Status</th><th /></tr>
                    </thead>
                    <tbody>
                        {memberships.map((m) => (
                            <tr key={m.organization.id}>
                                <td>
                                    <a href={`/admin/organizations/${m.organization.id}`}>{m.organization.name}</a>
                                    {' '}<span class="demo-text-secondary">({m.organization.slug})</span>
                                </td>
                                <td>
                                    <OrgRoleEditor
                                        key={`${m.organization.id}:${m.roles?.[0]?.code ?? ''}`}
                                        orgId={m.organization.id}
                                        userId={userId}
                                        currentCode={m.roles?.[0]?.code ?? 'org_member'}
                                        onSaved={refetch}
                                    />
                                </td>
                                <td><span class="demo-badge-status" data-status={m.status}>{m.status}</span></td>
                                <td style={{ textAlign: 'right' }}>
                                    <button
                                        type="button"
                                        class="vauth-btn vauth-btn-danger vauth-btn-sm"
                                        disabled={removeMember.loading}
                                        onClick={() => void onRemove(m)}
                                    >
                                        Remove
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            <div class="demo-add-row">
                <select
                    class="vauth-input"
                    value={selected}
                    onChange={(e) => setSelected((e.target as HTMLSelectElement).value)}
                >
                    <option value="">Add to organization…</option>
                    {addable.map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                </select>
                <button
                    type="button"
                    class="vauth-btn vauth-btn-secondary"
                    disabled={!selected || addMember.loading}
                    onClick={() => void onAdd()}
                >
                    {addMember.loading ? 'Adding…' : 'Add'}
                </button>
            </div>
            <p class="demo-hint">New members start as <code>org_member</code>; set their organization role above.</p>
        </section>
    );
}
