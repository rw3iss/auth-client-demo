import { useEffect, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { useListAllOrgs } from '@vendidit/auth-client/preact';
import type { Organization } from '@vendidit/auth-client';
import { AdminPage } from '../infra/guards/AdminPage.js';

/**
 * /admin/organizations — system_admin-only list of every organization
 * in the platform. Mirrors the structure of `AdminApplicationsPage`
 * so the back-office surface stays visually consistent.
 *
 * Each row links to the detail editor at `/admin/organizations/:id`,
 * and the "+ New organization" button routes to `/new`.
 *
 * Roles: `system_admin` only — matches the server-side
 * `requireSystemAdmin` check that gates every `/admin/organizations/*`
 * handler. `super_admin` is denied here even though the SDK call
 * succeeds at the list level, because every detail action depends on
 * system_admin anyway and exposing a half-broken UI would just confuse.
 */
export function AdminOrganizationsPage() {
    const location = useLocation();
    const list = useListAllOrgs();
    const [orgs, setOrgs] = useState<Organization[]>([]);

    const refetch = async () => {
        const result = await list.run();
        setOrgs(result ?? []);
    };

    useEffect(() => {
        void refetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <AdminPage roles={['system_admin']}>
            <div class="demo-admin-orgs-page">
                <header class="demo-page-header">
                    <div class="demo-page-header-row">
                        <div>
                            <h1>Organizations</h1>
                            <p>
                                Every organization registered against this auth-server.
                                Click a row to view members + edit; the "Members" column
                                links straight into the filtered users list.
                            </p>
                        </div>
                        <a
                            href="/admin/organizations/new"
                            class="vauth-btn vauth-btn-primary"
                        >
                            + New organization
                        </a>
                    </div>
                </header>

                {list.error && (
                    <div class="vauth-error" role="alert">{list.error.message}</div>
                )}

                <div class="vauth-users-table">
                    <header class="vauth-users-table-header">
                        <span class="vauth-users-table-count">{orgs.length} orgs</span>
                    </header>
                    <table>
                        <thead>
                            <tr>
                                <th>Slug</th>
                                <th>Name</th>
                                <th>Members</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orgs.map((o) => (
                                <tr
                                    key={o.id}
                                    class="vauth-users-table-row"
                                    onClick={() => location.route(`/admin/organizations/${o.id}`)}
                                    tabIndex={0}
                                    role="button"
                                >
                                    <td><code>{o.slug}</code></td>
                                    <td>{o.name}</td>
                                    <td>
                                        <a
                                            href={`/admin/users?organization_id=${encodeURIComponent(o.id)}`}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            view members →
                                        </a>
                                    </td>
                                </tr>
                            ))}
                            {orgs.length === 0 && !list.loading && (
                                <tr><td colSpan={3} class="vauth-users-table-empty">No organizations.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AdminPage>
    );
}
