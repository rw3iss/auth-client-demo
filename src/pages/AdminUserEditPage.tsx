import { useEffect, useState } from 'preact/hooks';
import { useLocation, useRoute } from 'preact-iso';
import { AdminUserEditPanel, SessionsList } from '@vendidit/auth-client/preact/ui/forms';
import {
    useGetUsersBulk,
    useAuth,
    useAdminRevokeUserSessions,
    useListUserRoles,
} from '@vendidit/auth-client/preact';
import type { LookupUserRecord } from '@vendidit/auth-client';
import { AdminPage } from '../infra/guards/AdminPage.js';
import { UserOrgsSection } from '../components/UserOrgsSection.js';
import { UserPoolsSection } from '../components/UserPoolsSection.js';
import { UserAppsSection } from '../components/UserAppsSection.js';

/**
 * /admin/users/:id — admin user editor. Pulls the user record by id
 * (via the bulk lookup endpoint — works for a single id, saves a
 * dedicated "fetch one user" endpoint), then drops <AdminUserEditPanel>.
 *
 * The "Delete user" affordance inside the panel is further gated on
 * the current user being system_admin (delete is a stricter operation
 * than the rest of the panel, which super_admin can also do).
 */
export function AdminUserEditPage() {
    const route = useRoute();
    const location = useLocation();
    const lookup = useGetUsersBulk();
    const rolesQuery = useListUserRoles();
    const snap = useAuth();
    const revokeAll = useAdminRevokeUserSessions();
    const [user, setUser] = useState<LookupUserRecord | null>(null);
    const [currentRoles, setCurrentRoles] = useState<string[]>([]);
    // Bumping this key remounts <SessionsList> so it refetches after
    // a "Sign out everywhere" — no formal cache-invalidation needed.
    const [sessionsKey, setSessionsKey] = useState(0);

    const userId = route.params.id;
    const callerIsSystemAdmin = (snap.claims?.roles ?? []).includes('system_admin');

    const refetchRoles = async (id: string) => {
        const roles = await rolesQuery.run(id);
        setCurrentRoles(roles.map((r) => r.code));
    };

    useEffect(() => {
        if (!userId) return;
        void lookup.run({ ids: [userId] }).then((results) => {
            setUser(results[0] ?? null);
        });
        void refetchRoles(userId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    const onRevokeAll = async () => {
        if (!userId) return;
        if (!window.confirm('Sign this user out of every device? They will need to log in again everywhere.')) return;
        await revokeAll.run(userId);
        setSessionsKey((k) => k + 1);
    };

    const sessionsSection = user && (
        <section>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>Active sessions</h2>
                <button
                    type="button"
                    class="vauth-btn vauth-btn-danger vauth-btn-sm"
                    onClick={onRevokeAll}
                    disabled={revokeAll.loading}
                >
                    {revokeAll.loading ? 'Signing out…' : 'Sign out everywhere'}
                </button>
            </header>
            <p class="demo-text-secondary" style={{ marginBottom: 'var(--space-3)' }}>
                Every active session for this user. Terminating one signs them out only on that
                device; "Sign out everywhere" revokes every refresh token and bumps the per-user
                token-version so outstanding access tokens are rejected cross-replica.
            </p>
            {revokeAll.error && (
                <div class="vauth-error" role="alert" style={{ marginBottom: 'var(--space-3)' }}>
                    {revokeAll.error.message}
                </div>
            )}
            <SessionsList key={sessionsKey} userId={user.id} />
        </section>
    );

    return (
        <AdminPage>
            <div class="demo-admin-user-edit-page">
                    <nav class="demo-breadcrumb">
                        <a href="/admin/users">← All users</a>
                    </nav>
                    {lookup.loading && !user && <p>Loading user…</p>}
                    {lookup.error && (
                        <div class="vauth-error" role="alert">{lookup.error.message}</div>
                    )}
                    {!lookup.loading && !user && !lookup.error && (
                        <p>User not found.</p>
                    )}
                    {user && (
                        <>
                            {/* Username/identity header — full width on top. */}
                            <AdminUserEditPanel user={user} include={['header']} />

                            {callerIsSystemAdmin ? (
                                <>
                                    {/* Row: Roles | User pools (half each, top-aligned). */}
                                    <div class="demo-cols-2">
                                        <div>
                                            <AdminUserEditPanel
                                                user={user}
                                                include={['roles']}
                                                currentRoles={currentRoles}
                                                onSaved={() => { void refetchRoles(user.id); }}
                                            />
                                        </div>
                                        <div>
                                            <UserPoolsSection userId={user.id} />
                                        </div>
                                    </div>

                                    {/* Organizations + Applications — full width. */}
                                    <UserOrgsSection userId={user.id} />
                                    <UserAppsSection userId={user.id} />

                                    {/* Row: Reset password | Account lockout. */}
                                    <div class="demo-cols-2">
                                        <div>
                                            <AdminUserEditPanel user={user} include={['password']} />
                                        </div>
                                        <div>
                                            <AdminUserEditPanel user={user} include={['lockout']} />
                                        </div>
                                    </div>

                                    {/* Row: Active sessions | Danger zone. */}
                                    <div class="demo-cols-2">
                                        <div>{sessionsSection}</div>
                                        <div>
                                            <AdminUserEditPanel
                                                user={user}
                                                include={['danger']}
                                                currentUserIsSystemAdmin
                                                onDeleted={() => location.route('/admin/users')}
                                            />
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* super_admin: pools/orgs/apps/lockout/danger are
                                        system-only, so just roles + reset password + sessions. */}
                                    <div class="demo-cols-2">
                                        <div>
                                            <AdminUserEditPanel
                                                user={user}
                                                include={['roles']}
                                                currentRoles={currentRoles}
                                                onSaved={() => { void refetchRoles(user.id); }}
                                            />
                                        </div>
                                        <div>
                                            <AdminUserEditPanel user={user} include={['password']} />
                                        </div>
                                    </div>
                                    {sessionsSection}
                                </>
                            )}
                        </>
                    )}
            </div>
        </AdminPage>
    );
}
