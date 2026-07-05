import type { ComponentChildren } from 'preact';
import { ProtectedRoute, RoleGate } from '@vendidit/auth-client/preact/ui/atoms';

/**
 * Admin-only page guard. Wraps the two-layer pattern used by every
 * `/admin/*` page:
 *
 *   1. <ProtectedRoute> — anonymous users see the "sign in first"
 *      pointer with a link to /login.
 *   2. <RoleGate anyOf={['system_admin', 'super_admin']}> —
 *      signed-in users without admin role see a unified
 *      "Admin access required" refusal panel.
 *
 * Override `roles` to admit a different role set (e.g. just
 * `system_admin` for platform-internal pages).
 *
 * Override `notAuthedFallback` / `notAuthorizedFallback` to tweak
 * per-page wording, but the defaults keep all admin routes
 * speaking with one voice.
 */
export interface AdminPageProps {
    children: ComponentChildren;
    /** Roles allowed through the gate. Default: ['system_admin', 'super_admin']. */
    roles?: string[];
    /** Override the anonymous-user fallback. */
    notAuthedFallback?: ComponentChildren;
    /** Override the wrong-role fallback. */
    notAuthorizedFallback?: ComponentChildren;
}

const DEFAULT_ROLES = ['system_admin', 'super_admin'];

const DefaultNotAuthed = () => (
    <p>
        Sign in to view this page.{' '}
        <a href="/login">Sign in →</a>
    </p>
);

const DefaultNotAuthorized = () => (
    <div style={{ padding: 'var(--space-12) 0' }}>
        <h1>Admin access required</h1>
        <p class="demo-text-secondary">
            Your account doesn't have the privileges to view this page.
        </p>
    </div>
);

export function AdminPage(props: AdminPageProps) {
    const roles = props.roles ?? DEFAULT_ROLES;
    return (
        <ProtectedRoute fallback={props.notAuthedFallback ?? <DefaultNotAuthed />}>
            <RoleGate anyOf={roles} fallback={props.notAuthorizedFallback ?? <DefaultNotAuthorized />}>
                {props.children}
            </RoleGate>
        </ProtectedRoute>
    );
}
