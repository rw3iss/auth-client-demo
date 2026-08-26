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

/**
 * Render a server timestamp as a locale date-TIME string, accepting
 * either wire shape.
 *
 * WHY IT TAKES BOTH. `InvitationRecord.expires_at` is an RFC 3339 STRING
 * on the wire (Go marshals `time.Time` that way), but the published
 * `@rw3iss/auth-shared` typings have declared it `number` — so the
 * declaration and the payload disagree, and code written against either
 * one alone breaks against the other. Both readings are handled here, in
 * one place, so a consumer cannot get it wrong: a string is parsed as a
 * date, a number is treated as UNIX SECONDS (`* 1000`, because `Date`
 * wants milliseconds and a raw seconds value silently lands in 1970).
 *
 * **Never returns "Invalid Date".** That string is what a wrong
 * assumption looks like on screen, and it looks like a broken row rather
 * than a bad type — an unparseable value is echoed back verbatim so the
 * actual payload is visible.
 *
 * Time-of-day is kept (unlike `formatDate`) because an expiry is a
 * deadline: the hour is the point.
 *
 * Returns the empty string for a missing value so callers can splice the
 * result inline without a guard.
 */
export function formatTimestamp(value?: string | number | null): string {
    if (value === null || value === undefined || value === '') return '';
    const d = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}
