import type { NamespaceInfo } from '@vendidit/auth-client';

/**
 * UserPoolsList — reusable read-only catalog of user pools with user
 * counts and the apps referencing each pool. Pools with zero users
 * are flagged "empty" (they exist only in app configs). Used by the
 * Applications & Services → User Pools tab and embeddable anywhere
 * else a pool overview is useful (e.g. the Users page).
 */
export interface UserPoolsListProps {
    namespaces: NamespaceInfo[];
    loading?: boolean;
    error?: string | null;
    /** Render app codes as links to the app list filter (optional). */
    appHref?: (code: string) => string;
    /** Compact mode drops the home/tag breakdown column. */
    compact?: boolean;
}

export function UserPoolsList(props: UserPoolsListProps) {
    if (props.loading) return <p>Loading pools…</p>;
    if (props.error) return <div class="vauth-error" role="alert">{props.error}</div>;
    if (props.namespaces.length === 0) return <p class="pool-chips-empty">No pools found.</p>;

    return (
        <table class="demo-table pools-table">
            <thead>
                <tr>
                    <th>Pool</th>
                    <th class="pools-num">Users</th>
                    {!props.compact && <th class="pools-num">Home / tagged</th>}
                    <th>Referenced by apps</th>
                </tr>
            </thead>
            <tbody>
                {props.namespaces.map((ns) => (
                    <tr key={ns.namespace}>
                        <td>
                            <code class="pool-name">{ns.namespace}</code>
                            {ns.user_count === 0 && (
                                <span class="pool-badge pool-badge-empty" title="No users — referenced by app config only">empty</span>
                            )}
                        </td>
                        <td class="pools-num">{ns.user_count}</td>
                        {!props.compact && (
                            <td class="pools-num">{ns.home_count} / {ns.tag_count}</td>
                        )}
                        <td>
                            {ns.app_codes.length === 0
                                ? <span class="pool-chips-empty">—</span>
                                : ns.app_codes.map((code: string, i: number) => (
                                    <span key={code}>
                                        {i > 0 && ', '}
                                        {props.appHref
                                            ? <a href={props.appHref(code)}><code>{code}</code></a>
                                            : <code>{code}</code>}
                                    </span>
                                ))}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
