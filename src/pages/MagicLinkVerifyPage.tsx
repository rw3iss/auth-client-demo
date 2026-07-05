import { useEffect, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { useVerifyMagicLink } from '@vendidit/auth-client/preact';
import { AuthShell } from '../infra/AuthShell.js';

/**
 * /auth/magic-link/verify — landing page for the link in the email.
 * Reads `?token=` from the URL, exchanges via AuthClient.verifyMagicLink,
 * and navigates home on success. Renders status copy in the meantime.
 *
 * The endpoint is one-shot — a refresh on this URL would re-attempt
 * with an already-consumed token and fail. The error state surfaces
 * that distinctly from the loading state so the user knows to request
 * a fresh link.
 */
export function MagicLinkVerifyPage() {
    const verify = useVerifyMagicLink();
    const location = useLocation();
    const [state, setState] = useState<'verifying' | 'done' | 'error'>('verifying');

    useEffect(() => {
        const token = typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('token')
            : null;
        if (!token) {
            setState('error');
            return;
        }
        void verify
            .run(token)
            .then(() => {
                setState('done');
                setTimeout(() => location.route('/'), 800);
            })
            .catch(() => setState('error'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <AuthShell>
            <header class="demo-auth-header">
                <h1>
                    {state === 'verifying' && 'Signing you in…'}
                    {state === 'done' && 'Signed in'}
                    {state === 'error' && 'Sign-in failed'}
                </h1>
                <p>
                    {state === 'verifying' && 'Hang tight — exchanging your link for a session.'}
                    {state === 'done' && 'Redirecting to the catalog.'}
                    {state === 'error' && (verify.error?.message ?? 'That link is invalid or expired. Request a fresh one.')}
                </p>
            </header>
            {state === 'error' && (
                <p class="demo-auth-footer">
                    <a href="/login">Back to sign in →</a>
                </p>
            )}
        </AuthShell>
    );
}
