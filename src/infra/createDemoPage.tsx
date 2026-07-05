import type { ComponentChildren } from 'preact';
import type { CatalogTier } from '../catalog.js';
import { findEntry } from '../catalog.js';
import { Breadcrumb } from './Breadcrumb.js';
import { DemoPanel } from './DemoPanel.js';

/**
 * Page factory. Collapses the standard catalog-page boilerplate —
 *
 *     // <>
 *     //     <Breadcrumb entry={entry} />
 *     //     <DemoPanel entry={entry} code={code} stageLayout="…">
 *     //         {/_ component _/}
 *     //     </DemoPanel>
 *     // </>
 *
 * — into a single declarative call. Most pages need only:
 *
 *     export default createDemoPage({
 *         tier: 'forms', id: 'login-form',
 *         code,
 *         stageLayout: 'flow',
 *         render: () => <LoginForm … />,
 *     });
 *
 * The render is a function (not a node) so the factory can defer
 * evaluation to render-time — important when the demo body uses
 * hooks (e.g. `useLocation`, `useState`) that can't run at
 * module-evaluation time.
 *
 * Catalog lookup happens at module-evaluation time. A typo in
 * `id` / `tier` raises a TypeError at the first import — fail-fast
 * is preferred over rendering an empty page.
 */
export interface CreateDemoPageOpts {
    tier: CatalogTier;
    id: string;
    /** Source code to display in the snippet block. */
    code: string;
    /** Stage layout for <DemoPanel>. Default "default". */
    stageLayout?: 'default' | 'center' | 'flow';
    /** Render the live demo body. Called fresh each render so hooks
     *  inside the body work normally. */
    render: () => ComponentChildren;
}

export function createDemoPage(opts: CreateDemoPageOpts) {
    const entry = findEntry(opts.tier, opts.id);
    if (!entry) {
        throw new Error(
            `createDemoPage: no catalog entry for ${opts.tier}/${opts.id} — ` +
            `add one to catalog.ts before creating the page.`,
        );
    }
    return function DemoPage() {
        return (
            <>
                <Breadcrumb entry={entry} />
                <DemoPanel entry={entry} code={opts.code} stageLayout={opts.stageLayout}>
                    {opts.render()}
                </DemoPanel>
            </>
        );
    };
}
