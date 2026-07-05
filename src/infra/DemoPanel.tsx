import type { ComponentChildren } from 'preact';
import type { CatalogEntry } from '../catalog.js';
import { findEntry, entryHref, CATALOG } from '../catalog.js';
import { CodeSnippet } from './CodeSnippet.js';

/**
 * Reverse-lookup table: id → entries that list it in `composedOf`.
 * Built once at module-load, lets demo pages cheaply show "Used inside"
 * cross-links without scanning the catalog every render.
 */
const CATALOG_USED_IN_INDEX: Map<string, CatalogEntry[]> = (() => {
    const m = new Map<string, CatalogEntry[]>();
    for (const e of CATALOG) {
        for (const id of e.composedOf ?? []) {
            const list = m.get(id) ?? [];
            list.push(e);
            m.set(id, list);
        }
    }
    return m;
})();

/**
 * Per-feature page wrapper. Renders:
 *   - Breadcrumb back to the index + tier
 *   - Title + summary
 *   - "Components used here" cross-link chips
 *   - Live stage (the demo)
 *   - Collapsible code snippet
 *   - Optional notes / caveats
 *
 * Use as the standard frame around every demo page so the layout
 * stays consistent without each page duplicating chrome.
 */
export interface DemoPanelProps {
    entry: CatalogEntry;
    /** The live component(s) for the demo. */
    children: ComponentChildren;
    /** Source code to display in the snippet block. */
    code: string;
    /** Stage layout. Default "default". */
    stageLayout?: 'default' | 'center' | 'flow';
}

export function DemoPanel(props: DemoPanelProps) {
    const { entry } = props;
    const composed = resolve(entry.composedOf);
    const related = resolve(entry.relatedTo);
    const usedIn = CATALOG_USED_IN_INDEX.get(entry.id) ?? [];

    return (
        <article class="demo-panel">
            <header class="demo-panel-header">
                <div>
                    <h1 class="demo-panel-title">{entry.name}</h1>
                    <p class="demo-panel-desc">{entry.description}</p>
                </div>
                <span class="demo-panel-id">{entry.componentName}</span>
            </header>
            <div class="demo-panel-body">
                <div class="demo-panel-stage" data-layout={props.stageLayout ?? 'default'}>
                    {props.children}
                </div>
                <CodeSnippet code={props.code} />
                {composed.length > 0 && (
                    <CrossLinks title="Components used here" entries={composed} />
                )}
                {usedIn.length > 0 && (
                    <CrossLinks title="Used inside" entries={usedIn} />
                )}
                {related.length > 0 && (
                    <CrossLinks title="Related" entries={related} />
                )}
                {entry.notes && (
                    <div class="demo-related">
                        <div class="demo-related-title">Notes</div>
                        <p class="demo-text-secondary">{entry.notes}</p>
                    </div>
                )}
            </div>
        </article>
    );
}

function CrossLinks(props: { title: string; entries: CatalogEntry[] }) {
    return (
        <div class="demo-related">
            <div class="demo-related-title">{props.title}</div>
            <div class="demo-related-links">
                {props.entries.map((c) => (
                    <a key={c.id} href={entryHref(c)}>{c.componentName}</a>
                ))}
            </div>
        </div>
    );
}

/** Look up entries by id across any tier — composedOf / relatedTo
 *  references can point to any tier regardless of the parent's. */
function resolve(ids: string[] | undefined): CatalogEntry[] {
    return (ids ?? [])
        .map((id) => findEntry('atoms', id) ?? findEntry('forms', id) ?? findEntry('flows', id))
        .filter((e): e is CatalogEntry => Boolean(e));
}

