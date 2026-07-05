/**
 * Small presentation helpers shared across the demo's admin detail
 * pages. Kept here (not in the SDK) because formatting is a
 * consumer choice — the SDK ships raw ISO timestamps and lets the
 * UI decide.
 */

/**
 * Render a server-issued RFC 3339 / ISO 8601 timestamp as a date-only
 * string in the user's locale, e.g. "May 22, 2026". Used in detail-page
 * headers where the wall-clock time of creation rarely matters and only
 * adds noise.
 *
 * Returns the empty string for an empty / missing input so callers can
 * splice the result inline without a guard.
 */
export function formatDate(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}
