import { useEffect, useMemo, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { UsersTable } from '@vendidit/auth-client/preact/ui/forms';
import {
    useListAllOrgs,
    useListApps,
} from '@vendidit/auth-client/preact';
import type {
    LookupUserRecord,
    Organization,
    AppRecord,
} from '@vendidit/auth-client';
import { AdminPage } from '../infra/guards/AdminPage.js';

/**
 * /admin/users — admin-gated user index with two filter dropdowns:
 *
 *   - **Application** — restrict to users with `user_apps` membership in
 *     one specific app, or "All" for unrestricted, or "(default)" to
 *     show users without any explicit app scoping. Forwarded as
 *     `?app_id=` on the wire (server support is pending — see comment
 *     in `auth-client/src/core/flows/admin.flow.ts`).
 *   - **Organization** — restrict to one org's members. Forwarded as
 *     `?organization_id=`.
 *
 * Both filters round-trip through the URL: navigating to
 * `/admin/users?app_id=…&organization_id=…` initialises the dropdowns
 * to the matching values; changing a dropdown rewrites the URL via
 * `history.replaceState` (preact-iso doesn't have a native query
 * setter). Selecting "All" clears the parameter from the URL.
 *
 * The "(default)" application option is intentionally distinct from
 * "All":
 *   - "All" — pass nothing → server returns every user.
 *   - "(default)" — pass `app_id=` with the empty string → semantically
 *     means "no app membership scoping at all", reserved for users
 *     that exist platform-wide without being granted into any specific
 *     app (the `base_user` case). The server currently treats this as
 *     "no filter", but the option is preserved so the UI conveys intent.
 */

const ALL = '__all__';
const DEFAULT = '__default__';

export function AdminUsersPage() {
    const location = useLocation();

    const [appId, setAppId] = useState<string>(ALL);
    const [organizationId, setOrganizationId] = useState<string>(ALL);

    const listApps = useListApps();
    const listOrgs = useListAllOrgs();
    const [apps, setApps] = useState<AppRecord[]>([]);
    const [orgs, setOrgs] = useState<Organization[]>([]);

    // Hydrate filter state from the URL once on mount + on URL change.
    // preact-iso updates `location.url` on every route change, including
    // our own replaceState — so we guard against echoing our own writes
    // by only running this when the URL params actually differ from
    // current state.
    useEffect(() => {
        const params = new URLSearchParams(location.query as Record<string, string>);
        const urlApp = params.get('app_id');
        const urlOrg = params.get('organization_id');
        const nextApp = urlApp === null ? ALL : urlApp === '' ? DEFAULT : urlApp;
        const nextOrg = urlOrg ?? ALL;
        if (nextApp !== appId) setAppId(nextApp);
        if (nextOrg !== organizationId) setOrganizationId(nextOrg);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.url]);

    useEffect(() => {
        void listApps.run().then((rows) => setApps(rows ?? []));
        void listOrgs.run().then((rows) => setOrgs(rows ?? []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // When the user changes a dropdown, rewrite the URL so the filter
    // state is shareable / bookmarkable. We use replaceState (not push)
    // because changing a filter shouldn't grow the browser history;
    // back-button should jump out of the page entirely.
    const updateUrl = (nextApp: string, nextOrg: string) => {
        const params = new URLSearchParams();
        if (nextApp === DEFAULT) params.set('app_id', '');
        else if (nextApp !== ALL) params.set('app_id', nextApp);
        if (nextOrg !== ALL) params.set('organization_id', nextOrg);
        const qs = params.toString();
        const url = qs ? `${location.path}?${qs}` : location.path;
        window.history.replaceState(null, '', url);
    };

    const onAppChange = (val: string) => {
        setAppId(val);
        updateUrl(val, organizationId);
    };
    const onOrgChange = (val: string) => {
        setOrganizationId(val);
        updateUrl(appId, val);
    };

    const tableAppId = useMemo(() => {
        if (appId === ALL) return undefined;
        if (appId === DEFAULT) return ''; // empty string = "default" semantically
        return appId;
    }, [appId]);
    const tableOrgId = organizationId === ALL ? undefined : organizationId;

    const filters = (
        <>
            <label class="demo-inline-filter">
                <span>App</span>
                <select
                    class="vauth-input"
                    value={appId}
                    onChange={(e) => onAppChange((e.target as HTMLSelectElement).value)}
                >
                    <option value={ALL}>All</option>
                    <option value={DEFAULT}>(default)</option>
                    {apps.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                </select>
            </label>
            <label class="demo-inline-filter">
                <span>Org</span>
                <select
                    class="vauth-input"
                    value={organizationId}
                    onChange={(e) => onOrgChange((e.target as HTMLSelectElement).value)}
                >
                    <option value={ALL}>All</option>
                    {orgs.map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                </select>
            </label>
        </>
    );

    return (
        <AdminPage>
            <div class="demo-admin-users">
                <header class="demo-page-header">
                    <h1>Users</h1>
                    <p>Every account in the system. Filter, search, paginate, click a row to edit.</p>
                </header>

                <UsersTable
                    appId={tableAppId}
                    organizationId={tableOrgId}
                    filters={filters}
                    onRowClick={(u: LookupUserRecord) => location.route(`/admin/users/${u.id}`)}
                />
            </div>
        </AdminPage>
    );
}
