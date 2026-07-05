/**
 * PoolChips — reusable chip-badge list for assigned pools (or any
 * string tags), each with an × to remove. The parent owns the list and
 * persistence; an optional confirm message gates destructive removals
 * (used on the user page, skipped on the unsaved app editor).
 */
export interface PoolChipsProps {
    items: string[];
    /** Called after the (optional) confirm passes. May reject — errors
     *  are the parent's concern (chips stay until the list re-renders). */
    onRemove: (name: string) => void | Promise<void>;
    disabled?: boolean;
    /** Shown when items is empty. */
    emptyText?: string;
    /** Return a window.confirm message to require confirmation; return
     *  null/undefined to remove without asking. */
    confirmMessage?: (name: string) => string | null | undefined;
    /** Optional extra label per chip (e.g. "(default)"). */
    annotate?: (name: string) => string | null | undefined;
}

export function PoolChips(props: PoolChipsProps) {
    if (props.items.length === 0) {
        return props.emptyText
            ? <p class="pool-chips-empty">{props.emptyText}</p>
            : null;
    }
    return (
        <ul class="pool-chips">
            {props.items.map((name) => {
                const note = props.annotate?.(name);
                return (
                    <li key={name} class="pool-chip">
                        <span class="pool-chip-name">{name}</span>
                        {note && <span class="pool-chip-note">{note}</span>}
                        <button
                            type="button"
                            class="pool-chip-x"
                            aria-label={`Remove ${name}`}
                            disabled={props.disabled}
                            onClick={() => {
                                const msg = props.confirmMessage?.(name);
                                if (msg && !window.confirm(msg)) return;
                                void props.onRemove(name);
                            }}
                        >
                            ×
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
