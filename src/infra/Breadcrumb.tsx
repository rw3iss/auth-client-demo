import type { CatalogEntry } from '../catalog.js';
import { TIER_META } from '../catalog.js';

export function Breadcrumb(props: { entry: CatalogEntry }) {
    const tier = TIER_META[props.entry.tier];
    return (
        <nav class="demo-breadcrumb" aria-label="Breadcrumb">
            <a href="/">Catalog</a>
            <span class="demo-breadcrumb-sep">/</span>
            <a href={`/#${props.entry.tier}`}>{tier.title}</a>
            <span class="demo-breadcrumb-sep">/</span>
            <span>{props.entry.name}</span>
        </nav>
    );
}
