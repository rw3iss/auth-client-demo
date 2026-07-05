import { useEffect, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { LoginForm, MagicLinkRequestForm } from '@vendidit/auth-client/preact/ui/forms';
import { SsoButtonGroup } from '@vendidit/auth-client/preact/ui/atoms';
import { useAppPolicy, useAuthReady, useIsAuthenticated } from '@vendidit/auth-client/preact';
import { demoConfig } from '../auth-client-config.js';
import { AuthShell } from '../infra/AuthShell.js';
import { GuestOnlyPage } from '../infra/guards/GuestOnlyPage.js';

/**
 * /login — anonymous-only landing page. Composes:
 *   - <GuestOnly> wrapper so signed-in users get redirected to home.
 *   - <useAppPolicy> to render an accurate form: SSO buttons filtered
 *     against `allowed_auth_methods`, email-domain hint pulled from
 *     `allowed_email_domains`.
 *   - <LoginForm> with the policy threaded in.
 *   - <SsoButtonGroup> below the form (only renders if SSO is allowed).
 *
 * For the auth-client-demo specifically the auth-server policy is
 * "password only, @vendidit.com only", so SSO buttons hide and the
 * form shows a domain hint above the email field.
 */
export function LoginPage() {
    const location = useLocation();
    const ready = useAuthReady();
    const authed = useIsAuthenticated();
    const { policy } = useAppPolicy(demoConfig.appCode);
    const [mode, setMode] = useState<'password' | 'magic-link'>('password');

    // Once auth resolves and the user is signed in, send them to the
    // index. GuestOnly's fallback handles render-time; this handles
    // the transition that happens AFTER a successful sign-in inside
    // this page (where the same page would otherwise show the form).
    useEffect(() => {
        if (ready && authed) location.route('/');
    }, [ready, authed]);

    const allowedDomains: string[] = policy?.allowed_email_domains ?? [];
    const ssoMethods: string[] = (policy?.allowed_auth_methods ?? []).filter((m: string) => m !== 'password');

    return (
        <GuestOnlyPage fallback={<p>Redirecting…</p>}>
            <AuthShell>
                <header class="demo-auth-header">
                    <h1>Sign in</h1>
                    <p>Welcome back to the Vendidit auth-client demo.</p>
                    {allowedDomains.length > 0 && (
                        <p class="demo-auth-hint">
                            This demo is restricted to <strong>{allowedDomains.map((d: string) => '@' + d).join(', ')}</strong> emails.
                        </p>
                    )}
                </header>
                <div class="demo-auth-tabs" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'password'}
                        class={`demo-auth-tab ${mode === 'password' ? 'demo-auth-tab-active' : ''}`}
                        onClick={() => setMode('password')}
                    >Password</button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === 'magic-link'}
                        class={`demo-auth-tab ${mode === 'magic-link' ? 'demo-auth-tab-active' : ''}`}
                        onClick={() => setMode('magic-link')}
                    >Email link</button>
                </div>
                {mode === 'password' ? (
                    <LoginForm
                        aboveForm={ssoMethods.length > 0
                            ? (
                                <>
                                    <SsoButtonGroup
                                        redirectUrl={typeof window !== 'undefined'
                                            ? `${window.location.origin}/flows/complete-sso-callback-flow`
                                            : '/'}
                                        allowedAuthMethods={ssoMethods}
                                    />
                                    <div class="vauth-divider" role="separator"><span>or with email</span></div>
                                </>
                            )
                            : null}
                        forgotPasswordHref="/auth/forgot"
                        onSuccess={() => location.route('/')}
                        belowSubmit={
                            <p class="demo-auth-footer">
                                No account? <a href="/register">Create one →</a>
                            </p>
                        }
                    />
                ) : (
                    <MagicLinkRequestForm appCode={demoConfig.appCode} />
                )}
            </AuthShell>
        </GuestOnlyPage>
    );
}
