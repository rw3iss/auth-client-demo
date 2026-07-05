import { useEffect } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { useAuthReady, useIsAuthenticated } from '@vendidit/auth-client/preact';
import { CATALOG_BY_TIER, TIER_META, entryHref } from '../catalog.js';
import type { CatalogTier } from '../catalog.js';

/**
 * Catalog homepage — three columns (atoms / forms / flows). Each
 * column header anchors at `#${tier}` so breadcrumbs from feature
 * pages can scroll the user back to their column. The list mirrors
 * the static CATALOG config; the same config feeds the route table,
 * so the index can never silently drift from the available pages.
 *
 * Gating: anonymous users get redirected to `/login`. The demo is a
 * Vendidit-internal tool, so we don't expose the catalog publicly.
 */
export function IndexPage() {
    const location = useLocation();
    const ready = useAuthReady();
    const authed = useIsAuthenticated();

    useEffect(() => {
        if (ready && !authed) location.route('/login');
    }, [ready, authed]);

    if (!ready) {
        return <p style={{ padding: 'var(--space-12) 0' }}>Loading…</p>;
    }
    if (!authed) {
        return <p style={{ padding: 'var(--space-12) 0' }}>Redirecting to sign in…</p>;
    }

    return (
        <>
            <header class="demo-page-header">
                <h1>Auth Client — feature catalog</h1>
                <p>
                    Every component, form, and flow shipped by <code>@vendidit/auth-client</code> + its Preact UI adapter,
                    rendered live with copy-paste code. Browse the columns below — atoms, forms, then full flows. Each demo
                    page mounts the component against the configured auth server and includes the exact import + JSX needed
                    to drop it into your app.
                </p>
            </header>
            <div class="demo-columns">
                {(Object.keys(TIER_META) as CatalogTier[]).map((tier) => (
                    <section key={tier} id={tier} class="demo-column">
                        <header class="demo-column-header">
                            <h2>{TIER_META[tier].title}</h2>
                            <p>{TIER_META[tier].description}</p>
                        </header>
                        <ul class="demo-column-list">
                            {CATALOG_BY_TIER[tier].map((entry) => (
                                <li key={entry.id}>
                                    <a class="demo-column-item" href={entryHref(entry)}>
                                        <span>
                                            <div class="demo-column-item-name">{entry.name}</div>
                                            <div class="demo-column-item-id" title={entry.summary}>{entry.componentName}</div>
                                        </span>
                                        <span class="demo-column-item-arrow">→</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </>
    );
}
