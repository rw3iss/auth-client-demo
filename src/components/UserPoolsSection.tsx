import { useEffect, useState } from 'preact/hooks';
import {
    useListNamespaces,
    useGetUserNamespaces,
    useSetUserHomeNamespace,
    useAddUserNamespace,
    useRemoveUserNamespace,
} from '@vendidit/auth-client/preact';
import type { NamespaceInfo } from '@vendidit/auth-client';
import { PoolSearchInput } from './PoolSearchInput.js';
import { PoolChips } from './PoolChips.js';

/**
 * UserPoolsSection — system_admin management of one user's pools on
 * the admin user page: a select for the default (home) pool, the tag
 * pools as removable chips (confirmed), and the PoolSearchInput to
 * tag the user into more pools.
 */
export function UserPoolsSection({ userId }: { userId: string }) {
    const listNamespaces = useListNamespaces();
    const getUserNs = useGetUserNamespaces();
    const setHome = useSetUserHomeNamespace();
    const addNs = useAddUserNamespace();
    const removeNs = useRemoveUserNamespace();

    const [home, setHomeState] = useState('');
    const [tags, setTags] = useState<string[]>([]);
    const [catalog, setCatalog] = useState<NamespaceInfo[]>([]);
    const [error, setError] = useState<string | null>(null);

    const refetch = async () => {
        const res = await getUserNs.run(userId);
        if (res) {
            setHomeState(res.namespace);
            setTags(res.namespaces);
        }
    };

    useEffect(() => {
        void refetch();
        void listNamespaces.run({}).then((rows) => setCatalog(rows ?? []));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId]);

    const poolNames = catalog.map((n) => n.namespace);
    // The home-pool select offers every known pool plus the current
    // value (in case it's not in the catalog for some reason).
    const homeOptions = Array.from(new Set([home, ...poolNames].filter(Boolean)));

    const onHomeChange = async (next: string) => {
        if (!next || next === home) return;
        if (!window.confirm(
            `Move this user's default pool to '${next}'?\n\nApps whose pool set doesn't include '${next}' will no longer see this account at login (their tag pools still match).`,
        )) return;
        setError(null);
        try {
            await setHome.run({ userId, namespace: next });
            await refetch();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    const onAddTag = async (name: string) => {
        await addNs.run({ userId, namespace: name });
        await refetch();
    };

    const onRemoveTag = async (name: string) => {
        setError(null);
        try {
            await removeNs.run({ userId, namespace: name });
            await refetch();
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
    };

    return (
        <section class="demo-card">
            <h2>User pools</h2>
            <p class="demo-hint" style={{ marginTop: '-4px', marginBottom: 'var(--space-3)' }}>
                Pools this user belongs to. Email is unique per pool.
            </p>
            {error && <div class="vauth-error" role="alert">{error}</div>}
            <div class="demo-field">
                <label class="demo-field-label">Default pool</label>
                <div class="demo-field-input">
                    <select
                        class="vauth-input"
                        value={home}
                        disabled={setHome.loading}
                        onChange={(e) => void onHomeChange((e.target as HTMLSelectElement).value)}
                    >
                        {homeOptions.map((p) => (
                            <option key={p} value={p}>{p}</option>
                        ))}
                    </select>
                </div>
            </div>
            <div class="demo-field">
                <label class="demo-field-label">Other pools</label>
                <div class="demo-field-input">
                    <div style={{ paddingBottom: 'var(--space-2)' }}>
                        <PoolChips
                            items={tags}
                            disabled={removeNs.loading}
                            emptyText="No other pools."
                            confirmMessage={(name) =>
                                `Remove this user from pool '${name}'?\n\nApps that match only on '${name}' will no longer see this account at login.`}
                            onRemove={onRemoveTag}
                        />
                    </div>
                    <PoolSearchInput
                        suggestions={poolNames}
                        excluded={[home, ...tags]}
                        placeholder="Add to another pool…"
                        onAdd={onAddTag}
                    />
                </div>
            </div>
        </section>
    );
}
