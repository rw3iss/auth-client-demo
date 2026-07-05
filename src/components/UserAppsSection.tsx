import { useEffect, useState } from 'preact/hooks';
import {
    useAdminListUserApps,
    useAdminGrantUserApp,
    useAdminRevokeUserApp,
    useListApps,
} from '@vendidit/auth-client/preact';
import type { AppRecord } from '@vendidit/auth-client';

/**
 * UserAppsSection — system_admin management of a user's application
 * access (user_apps grants) on the admin user page: active grants
 * with revoke (confirmed) + a grant dropdown of apps they don't have.
 */
export function UserAppsSection({ userId }: { userId: string }) {
    const listUserApps = useAdminListUserApps();
    const grant = useAdminGrantUserApp();
    const revoke = useAdminRevokeUserApp();
    const listApps = useListApps();

    const [userApps, setUserApps] = useState<AppRecord[]>([]);
    const [allApps, setAllApps] = useState<AppRecord[]>([]);
    const [selected, setSelected] = useState('');
    const [error, setError] = useState<string | null>(null);

    const refetch = async () => {
        setUserApps(await listUserApps.run(userId) ?? []);
    };

    useEffect(() => {
        void refetch();
        void listApps.run().then((rows) => setAllApps(rows ?? []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    const memberAppIds = new Set(userApps.map((a) => a.id));
    const grantable = allApps.filter((a) => !memberAppIds.has(a.id) && a.status === 'active');

    const onGrant = async () => {
        if (!selected) return;
        setError(null);
        try {
            await grant.run({ userId, appId: selected });
            setSelected('');
            await refetch();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    const onRevoke = async (app: AppRecord) => {
        if (!window.confirm(`Revoke this user's access to "${app.name}"?\n\nNew logins to that app are refused (until re-granted, or auto-grant re-admits them on next login). Identity and other apps are untouched.`)) return;
        setError(null);
        try {
            await revoke.run({ userId, appId: app.id });
            await refetch();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    return (
        <section class="demo-card">
            <h2>Applications</h2>
            <p class="demo-hint demo-section-intro">
                Apps this user can log in to (<code>user_apps</code> grants). Access is separate from
                identity — note that apps with auto-grant enabled re-admit the user on their next login.
            </p>
            {error && <div class="vauth-error" role="alert">{error}</div>}
            {listUserApps.loading && userApps.length === 0 && <p>Loading…</p>}
            {userApps.length === 0 && !listUserApps.loading && (
                <p class="pool-chips-empty">No application access granted.</p>
            )}
            {userApps.length > 0 && (
                <table class="demo-table">
                    <thead>
                        <tr><th>Application</th><th>Code</th><th>Status</th><th /></tr>
                    </thead>
                    <tbody>
                        {userApps.map((a) => (
                            <tr key={a.id}>
                                <td><a href={`/admin/applications/${a.id}`}>{a.name}</a></td>
                                <td><code>{a.code}</code></td>
                                <td><span class="demo-badge-status" data-status={a.status}>{a.status}</span></td>
                                <td style={{ textAlign: 'right' }}>
                                    <button
                                        type="button"
                                        class="vauth-btn vauth-btn-danger vauth-btn-sm"
                                        disabled={revoke.loading}
                                        onClick={() => void onRevoke(a)}
                                    >
                                        Revoke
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
                    <option value="">Grant access to application…</option>
                    {grantable.map((a) => (
                        <option key={a.id} value={a.id}>{a.name} ({a.code})</option>
                    ))}
                </select>
                <button
                    type="button"
                    class="vauth-btn vauth-btn-secondary"
                    disabled={!selected || grant.loading}
                    onClick={() => void onGrant()}
                >
                    {grant.loading ? 'Granting…' : 'Add'}
                </button>
            </div>
        </section>
    );
}
