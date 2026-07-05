import { useEffect, useMemo, useState } from 'preact/hooks';
import {
    useAdminListOrgMembers,
    useAdminSetOrgMemberRoles,
} from '@vendidit/auth-client/preact';
import type { OrgMemberRecord } from '@vendidit/auth-client';

/**
 * "Organization admin" card on /admin/organizations/:id — shows who
 * currently holds the `org_admin` role and lets a system_admin hand
 * it to a different member.
 *
 * Save semantics (via PUT .../members/{userId}/roles, set-based):
 *   - the selected member's roles become `current ∪ {org_admin}`;
 *   - every OTHER member holding `org_admin` is demoted to
 *     `current ∖ {org_admin}` — falling back to `org_member` when
 *     that would leave them role-less (a member with zero org roles
 *     is a confusing state the server's AddMember path also avoids).
 *
 * The server validates org-scoped codes and applies each member's
 * change atomically; the swap itself is two requests, so on partial
 * failure we reload and surface the true state rather than guessing.
 */

/** The admin members API nests the user record; the SDK's
 *  OrgMemberRecord models the flattened self-service shape. Accept both. */
type MemberRow = OrgMemberRecord & {
    user?: { email?: string; display_name?: string; first_name?: string; last_name?: string };
};

const memberLabel = (m: MemberRow): string =>
    m.user?.email ?? m.email ?? m.user?.display_name ?? m.display_name ?? m.user_id;

const hasOrgAdmin = (m: MemberRow): boolean =>
    (m.roles ?? []).some((r) => r.code === 'org_admin');

export function OrgAdminCard({ orgId }: { orgId: string }) {
    const listMembers = useAdminListOrgMembers();
    const setRoles = useAdminSetOrgMemberRoles();

    const [members, setMembers] = useState<MemberRow[]>([]);
    const [selected, setSelected] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [savedFlag, setSavedFlag] = useState(false);

    const reload = async () => {
        const rows = (await listMembers.run(orgId)) as MemberRow[] | undefined;
        const active = (rows ?? []).filter((m) => (m.status ?? 'active') === 'active');
        setMembers(active);
        const admin = active.find(hasOrgAdmin);
        setSelected(admin?.user_id ?? '');
    };

    useEffect(() => {
        void reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orgId]);

    const currentAdmins = useMemo(() => members.filter(hasOrgAdmin), [members]);
    const currentAdminIds = useMemo(() => currentAdmins.map((m) => m.user_id), [currentAdmins]);
    const dirty = selected !== '' && !(currentAdminIds.length === 1 && currentAdminIds[0] === selected);

    const onSave = async () => {
        if (!dirty) return;
        const target = members.find((m) => m.user_id === selected);
        if (!target) return;
        const ok = window.confirm(
            `Make ${memberLabel(target)} the organization admin?\n\n` +
            (currentAdmins.length > 0
                ? `${currentAdmins.map(memberLabel).join(', ')} will lose the Organization Admin role for this org.`
                : 'No member currently holds the role.') +
            '\n\nTakes effect on each user’s next token refresh.',
        );
        if (!ok) return;

        setError(null);
        setSavedFlag(false);
        try {
            // Promote first — if this fails, nobody has been demoted.
            const targetRoles = Array.from(new Set([
                ...(target.roles ?? []).map((r) => r.code),
                'org_admin',
            ]));
            await setRoles.run({ orgId, userId: target.user_id, roleCodes: targetRoles });

            // Demote every other current admin.
            for (const prev of currentAdmins) {
                if (prev.user_id === target.user_id) continue;
                const remaining = (prev.roles ?? []).map((r) => r.code).filter((c) => c !== 'org_admin');
                await setRoles.run({
                    orgId,
                    userId: prev.user_id,
                    roleCodes: remaining.length > 0 ? remaining : ['org_member'],
                });
            }
            setSavedFlag(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            // Always re-read the truth (handles partial failure honestly).
            await reload();
        }
    };

    return (
        <section class="demo-card">
            <h2>Organization admin</h2>
            <p class="demo-hint demo-section-intro">
                Holder of the <code>org_admin</code> role for this organization. Changing it
                removes the role from the current holder{currentAdmins.length > 1 ? 's' : ''} and
                assigns it to the selected member (their other org roles are kept).
            </p>

            {listMembers.error && (
                <div class="vauth-error" role="alert">{listMembers.error.message}</div>
            )}
            {error && <div class="vauth-error" role="alert">{error}</div>}
            {savedFlag && <div class="vauth-success" role="status">Organization admin updated.</div>}

            <div class="demo-field">
                <label class="demo-field-label">Admin</label>
                <div class="demo-field-input">
                    <select
                        class="vauth-input"
                        value={selected}
                        disabled={members.length === 0}
                        onChange={(e) => { setSelected((e.target as HTMLSelectElement).value); setSavedFlag(false); }}
                    >
                        {selected === '' && <option value="">— no admin assigned —</option>}
                        {members.map((m) => (
                            <option key={m.user_id} value={m.user_id}>
                                {memberLabel(m)}
                                {hasOrgAdmin(m) ? ' (current admin)' : ''}
                            </option>
                        ))}
                    </select>
                    {members.length === 0 && !listMembers.loading && (
                        <p class="demo-hint">This organization has no active members to choose from.</p>
                    )}
                </div>
            </div>

            <div class="demo-form-actions">
                <button
                    type="button"
                    class="vauth-btn vauth-btn-primary"
                    disabled={!dirty || setRoles.loading}
                    onClick={onSave}
                >
                    {setRoles.loading ? 'Saving…' : 'Change admin'}
                </button>
            </div>
        </section>
    );
}
