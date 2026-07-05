import type { ComponentChildren } from 'preact';

/**
 * Centred card chrome used by every standalone auth flow page —
 * /login, /register, /auth/forgot, /auth/reset, /auth/verify-email,
 * /auth/magic-link/verify.
 *
 * Pulled out into a single component so spacing / padding / max-width
 * tweaks happen in one place instead of five. The visual treatment
 * lives in `.demo-auth-shell` (see `styles/demo-app.css`); this is
 * the JSX wrapper.
 *
 * Passes through `className` so callers can layer per-page tweaks on
 * top of the base shell without re-implementing it.
 */
export interface AuthShellProps {
    children: ComponentChildren;
    /** Extra classes appended after `demo-auth-shell`. */
    className?: string;
}

export function AuthShell({ children, className }: AuthShellProps) {
    return (
        <div class={`demo-auth-shell${className ? ' ' + className : ''}`}>
            {children}
        </div>
    );
}
