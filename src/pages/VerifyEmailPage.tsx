import { useEffect, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { useVerifyEmail } from '@vendidit/auth-client/preact';
import { AuthShell } from '../infra/AuthShell.js';

/**
 * /auth/verify-email — landing page for the link in the verification
 * email. Reads `?token=` from the URL, POSTs it to the auth-server
 * via AuthClient.verifyEmail, then bounces the user to /login.
 *
 * Verification happens in the background so the user sees branded
 * demo chrome the whole time. The endpoint is one-shot — refreshing
 * this URL re-attempts with an already-consumed token, which we
 * surface as a distinct error state (not a generic failure) so the
 * user knows the link already worked.
 *
 * Why this page exists in the client (not the auth-server): keeps
 * branding consistent with the app the user signed up in, and
 * lets each consuming app handle the post-verify UX (auto-login,
 * redirect to onboarding, etc.) without auth-server knowing the
 * app's UI conventions.
 */
export function VerifyEmailPage() {
    const verify = useVerifyEmail();
    const location = useLocation();
    const [state, setState] = useState<'verifying' | 'done' | 'error' | 'no-token'>('verifying');

    useEffect(() => {
        const token = typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('token')
            : null;
        if (!token) {
            setState('no-token');
            return;
        }
        void verify
            .run(token)
            .then(() => {
                setState('done');
                setTimeout(() => location.route('/login'), 1500);
            })
            .catch(() => setState('error'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <AuthShell>
            <header class="demo-auth-header">
                <h1>
                    {state === 'verifying' && 'Verifying your email…'}
                    {state === 'done' && 'Email verified'}
                    {state === 'error' && 'Verification failed'}
                    {state === 'no-token' && 'Missing verification token'}
                </h1>
                <p>
                    {state === 'verifying' && 'Hang tight — confirming your address with the auth server.'}
                    {state === 'done' && 'Your email is confirmed. Redirecting to sign in…'}
                    {state === 'error' && (verify.error?.message ?? 'That verification link is invalid, expired, or already used. You can request a fresh one from the sign-in page.')}
                    {state === 'no-token' && 'This URL is missing a token. Click the link in your verification email to try again.'}
                </p>
            </header>
            {(state === 'error' || state === 'no-token') && (
                <p class="demo-auth-footer">
                    <a href="/login">Back to sign in →</a>
                </p>
            )}
        </AuthShell>
    );
}
