import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';

/**
 * PoolSearchInput — reusable type-ahead pool (namespace) picker.
 *
 * One text input + a filterable dropdown of known pools:
 *   - focus / typing opens the dropdown, filtered to the query;
 *   - ArrowUp/ArrowDown move the highlight, Enter on a highlighted
 *     item populates it into the input (dropdown closes), Escape
 *     closes the dropdown;
 *   - Enter with the dropdown closed (or nothing highlighted), or the
 *     "Add" button, submits the input value via onAdd;
 *   - submitting a name that isn't a known pool still works (pools
 *     are virtual) but surfaces a warning: "Pool 'x' does not exist yet."
 *
 * Stateless about the owning list — the parent supplies known pool
 * names + an exclusion list (already-added) and handles persistence
 * in onAdd. Works the same for an app's pool config or a user's tags.
 */
export interface PoolSearchInputProps {
    /** Known pool names to suggest (e.g. from useListNamespaces()). */
    suggestions: string[];
    /** Names hidden from the dropdown (already added / the home pool). */
    excluded?: string[];
    /** Called with the normalized pool name; `exists` = was a known pool.
     *  May throw / reject — the error message is shown below the input. */
    onAdd: (name: string, info: { exists: boolean }) => void | Promise<void>;
    placeholder?: string;
    disabled?: boolean;
    addLabel?: string;
    /** Warn (non-blocking) when the added pool isn't a known one. Default true. */
    warnOnUnknown?: boolean;
}

const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 100);

export function PoolSearchInput(props: PoolSearchInputProps) {
    const listId = useId();
    const [value, setValue] = useState('');
    const [open, setOpen] = useState(false);
    const [highlight, setHighlight] = useState(-1);
    const [warning, setWarning] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    const excluded = useMemo(() => new Set(props.excluded ?? []), [props.excluded]);
    const filtered = useMemo(() => {
        const q = value.trim().toLowerCase();
        return props.suggestions
            .filter((s) => !excluded.has(s))
            .filter((s) => !q || s.includes(q))
            .slice(0, 8);
    }, [props.suggestions, excluded, value]);

    // Close on outside click.
    useEffect(() => {
        const onDocClick = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, []);

    const submit = async (raw: string) => {
        const name = normalize(raw.trim());
        if (!name || busy) return;
        const exists = props.suggestions.includes(name);
        setWarning(null);
        setError(null);
        setBusy(true);
        try {
            await props.onAdd(name, { exists });
            setValue('');
            setOpen(false);
            if (!exists && (props.warnOnUnknown ?? true)) {
                setWarning(`Pool '${name}' does not exist yet — it will be created by this assignment.`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setBusy(false);
        }
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) { setOpen(true); setHighlight(0); return; }
            setHighlight((h) => Math.min(h + 1, filtered.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
        } else if (e.key === 'Escape') {
            setOpen(false);
            setHighlight(-1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (open && highlight >= 0 && highlight < filtered.length) {
                // First Enter on a highlighted suggestion only populates
                // the input; a second Enter (dropdown closed) adds it.
                setValue(filtered[highlight]);
                setOpen(false);
                setHighlight(-1);
            } else {
                void submit(value);
            }
        }
    };

    return (
        <div class="pool-search" ref={rootRef}>
            <div class="pool-search-row">
                <div class="pool-search-inputwrap">
                    <input
                        class="vauth-input"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={listId}
                        aria-autocomplete="list"
                        value={value}
                        disabled={props.disabled || busy}
                        placeholder={props.placeholder ?? 'Search or enter a pool…'}
                        onFocus={() => setOpen(true)}
                        onInput={(e) => {
                            setValue(normalize((e.target as HTMLInputElement).value));
                            setOpen(true);
                            setHighlight(-1);
                            setWarning(null);
                            setError(null);
                        }}
                        onKeyDown={onKeyDown}
                    />
                    {open && filtered.length > 0 && (
                        <ul class="pool-search-dropdown" id={listId} role="listbox">
                            {filtered.map((s, i) => (
                                <li
                                    key={s}
                                    role="option"
                                    aria-selected={i === highlight}
                                    class={`pool-search-option${i === highlight ? ' is-highlighted' : ''}`}
                                    onMouseEnter={() => setHighlight(i)}
                                    onMouseDown={(e) => {
                                        // mousedown (not click) so the input doesn't blur first
                                        e.preventDefault();
                                        setValue(s);
                                        setOpen(false);
                                        setHighlight(-1);
                                    }}
                                >
                                    {s}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                <button
                    type="button"
                    class="vauth-btn vauth-btn-secondary vauth-btn-sm"
                    disabled={props.disabled || busy || !value.trim()}
                    onClick={() => void submit(value)}
                >
                    {busy ? 'Adding…' : (props.addLabel ?? 'Add')}
                </button>
            </div>
            {warning && <p class="pool-search-warning" role="status">{warning}</p>}
            {error && <p class="vauth-error" role="alert">{error}</p>}
        </div>
    );
}
