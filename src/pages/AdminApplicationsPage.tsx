import { useEffect, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { useListApps, useListNamespaces } from '@vendidit/auth-client/preact';
import type { AppRecord, NamespaceInfo } from '@vendidit/auth-client';
import { AdminPage } from '../infra/guards/AdminPage.js';
import { AdminServicesTab } from './AdminServicesTab.js';
import { UserPoolsList } from '../components/UserPoolsList.js';

/**
 * /admin/applications — "Applications & Services", the system_admin
 * view of BOTH consumer registries on the auth-server:
 *
 *   - Applications tab — the `apps` registry: user-facing login
 *     surfaces (SPAs, portals). Rows open the detail editor at
 *     `/admin/applications/:id`.
 *   - Services tab — the `m2m_clients` registry: machine credentials
 *     for the OAuth2 client_credentials grant (service tokens).
 *   - User pools tab — the virtual pool catalog (`/admin/namespaces`):
 *     every pool with user counts; empty (config-only) pools flagged.
 *
 * The two registries are deliberately unrelated tables; the tabs are
 * a UX grouping of "things that consume the auth-server", not a data
 * relationship. Deep-link with `?tab=services`.
 *
 * Per the platform model, only `system_admin` can manage either
 * registry (m2m especially — those credentials sit below every other
 * admin tier), so the whole page is gated `roles: ['system_admin']`.
 */

type Tab = 'apps' | 'services' | 'pools';

export function AdminApplicationsPage() {
    const location = useLocation();
    const q = location.query?.['tab'];
    const initialTab: Tab = q === 'services' ? 'services' : q === 'pools' ? 'pools' : 'apps';
    const [tab, setTab] = useState<Tab>(initialTab);

    const switchTab = (next: Tab) => {
        setTab(next);
        // Keep the URL shareable without triggering a re-route.
        const url = next === 'apps' ? '/admin/applications' : `/admin/applications?tab=${next}`;
        window.history.replaceState(null, '', url);
    };

    return (
        <AdminPage roles={['system_admin']}>
            <div class="demo-admin-apps-page">
                <nav class="demo-auth-tabs demo-registry-tabs" aria-label="Registry">
                    <button
                        type="button"
                        class={`demo-auth-tab ${tab === 'apps' ? 'demo-auth-tab-active' : ''}`}
                        onClick={() => switchTab('apps')}
                    >
                        Applications
                    </button>
                    <button
                        type="button"
                        class={`demo-auth-tab ${tab === 'services' ? 'demo-auth-tab-active' : ''}`}
                        onClick={() => switchTab('services')}
                    >
                        Services
                    </button>
                    <button
                        type="button"
                        class={`demo-auth-tab ${tab === 'pools' ? 'demo-auth-tab-active' : ''}`}
                        onClick={() => switchTab('pools')}
                    >
                        User pools
                    </button>
                </nav>

                {tab === 'apps' && <ApplicationsTab />}
                {tab === 'services' && <AdminServicesTab />}
                {tab === 'pools' && <UserPoolsTab />}
            </div>
        </AdminPage>
    );
}

/** The original applications list, unchanged behavior. */
function ApplicationsTab() {
    const location = useLocation();
    const list = useListApps();
    const [apps, setApps] = useState<AppRecord[]>([]);

    const refetch = async () => {
        const result = await list.run();
        setApps(result ?? []);
    };

    useEffect(() => {
        void refetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <header class="demo-page-header">
                <div class="demo-page-header-row">
                    <div>
                        <h1>Applications</h1>
                        <p>
                            Every consuming app registered against this auth-server.
                            Apps gate which clients can mint tokens — register a new app
                            before pointing a SPA or service at <code>/auth/login</code>.
                        </p>
                    </div>
                    <a
                        href="/admin/applications/new"
                        class="vauth-btn vauth-btn-primary"
                    >
                        + Register app
                    </a>
                </div>
            </header>

            {list.error && (
                <div class="vauth-error" role="alert">{list.error.message}</div>
            )}

            <div class="vauth-users-table">
                <header class="vauth-users-table-header">
                    <span class="vauth-users-table-count">{apps.length} apps</span>
                </header>
                <table>
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Name</th>
                            <th>Status</th>
                            <th>Auto-grant</th>
                            <th>Services</th>
                            <th>Created</th>
                        </tr>
                    </thead>
                    <tbody>
                        {apps.map((a) => (
                            <tr
                                key={a.id}
                                class="vauth-users-table-row"
                                onClick={() => location.route(`/admin/applications/${a.id}`)}
                                tabIndex={0}
                                role="button"
                            >
                                <td><code>{a.code}</code></td>
                                <td>{a.name}</td>
                                <td>
                                    <span class={`vauth-pill vauth-pill-${a.status === 'active' ? 'success' : 'muted'}`}>
                                        {a.status}
                                    </span>
                                </td>
                                <td>{a.auto_grant_on_signup ? 'yes' : 'no'}</td>
                                <td>{a.service_codes.join(', ') || '—'}</td>
                                <td>{new Date(a.created_at).toLocaleDateString()}</td>
                            </tr>
                        ))}
                        {apps.length === 0 && !list.loading && (
                            <tr><td colSpan={6} class="vauth-users-table-empty">No apps registered.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </>
    );
}

/**
 * User pools tab — the aggregated pool catalog from
 * `GET /admin/namespaces`, rendered with the reusable <UserPoolsList>.
 */
function UserPoolsTab() {
    const list = useListNamespaces();
    const [pools, setPools] = useState<NamespaceInfo[]>([]);

    useEffect(() => {
        void list.run({ forceRefresh: true }).then((rows) => setPools(rows ?? []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <header class="demo-page-header">
                <h1>User pools</h1>
                <p>
                    Pools segregate identity — email is unique per pool. Pools are
                    <em> virtual</em>: a pool exists because a user lives in it, is tagged into it,
                    or an app's pool config references it. Pools flagged <strong>empty</strong> are
                    referenced by an app but hold no users yet.
                </p>
            </header>
            <UserPoolsList
                namespaces={pools}
                loading={list.loading && pools.length === 0}
                error={list.error?.message ?? null}
            />
        </>
    );
}
