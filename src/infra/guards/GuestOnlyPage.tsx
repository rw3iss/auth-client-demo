import type { ComponentChildren } from 'preact';
import { GuestOnly } from '@vendidit/auth-client/preact/ui/atoms';

/**
 * Anonymous-only page guard. Signed-in users see a uniform
 * "you're already signed in" pointer back to the demo home.
 *
 * Override `fallback` if a specific page needs different wording
 * (e.g. mid-flight "Redirecting…" on /login).
 */
export interface GuestOnlyPageProps {
    children: ComponentChildren;
    fallback?: ComponentChildren;
}

const DefaultFallback = () => (
    <p>
        You're already signed in.{' '}
        <a href="/">Back to demo →</a>
    </p>
);

export function GuestOnlyPage(props: GuestOnlyPageProps) {
    return (
        <GuestOnly fallback={props.fallback ?? <DefaultFallback />}>
            {props.children}
        </GuestOnly>
    );
}
