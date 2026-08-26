import { useState } from 'preact/hooks';
import { useRequestPasswordReset, useResetPassword } from '@rw3iss/auth-client/preact';
import { demoConfig } from '../auth-client-config.js';

/**
 * PasswordResetRoundTrip — both halves of the anonymous password-reset
 * round trip on one page, wired to the real SDK actions:
 *
 *   step 1  useRequestPasswordReset() → client.account.requestPasswordReset(email, appCode?)
 *   step 2  useResetPassword()        → client.account.resetPassword(token, newPassword)
 *
 * WHY THIS EXISTS SEPARATELY FROM `CompletePasswordResetFlow`.
 * That component is the drop-in route: it branches on whether the URL
 * carries a token and renders the right form. It is the thing you ship.
 * This page is the thing you read when the shipped one confuses you —
 * it shows the two calls, their arguments, the endpoint each hits, and
 * every state each can land in, INCLUDING the states that look like
 * bugs and are not.
 *
 * THE ONE THAT LOOKS LIKE A BUG: step 1 answers exactly the same way
 * for a registered address and for an address that has never existed.
 * That is anti-enumeration and it is deliberate — see the callout in
 * the success state. A demo that only ever showed the happy path with
 * a real account would leave the reader believing the endpoint confirms
 * the account, which is the opposite of what it does.
 *
 * Neither call is authenticated, and neither mutates the AuthClient's
 * token state — a credential change is not a session. That is why the
 * success state links to sign-in rather than pretending to be signed in.
 */

/** The four states of the SDK's `ActionState` lifecycle, as one word. */
type CallState = 'idle' | 'loading' | 'success' | 'error';

/**
 * Collapse an action hook's flags into one state name.
 *
 * NOTE both of these actions resolve to `void` — there is no payload to
 * check, so success is "ran, finished, did not throw". Reading
 * `data !== null` here (the obvious guess) would report `error` forever.
 */
function callStateOf(a: { isIdle: boolean; loading: boolean; error: Error | null }): CallState {
    if (a.loading) return 'loading';
    if (a.error) return 'error';
    if (a.isIdle) return 'idle';
    return 'success';
}

/** An address in the reserved `.invalid` TLD — guaranteed by RFC 2606
 *  never to resolve, so requesting a reset for it cannot possibly reach
 *  a real person. The point of the button that fills it in is that the
 *  response is identical to a real one. */
const NONEXISTENT_ADDRESS = 'nobody-demo-test@example.invalid';

function tokenFromUrl(): string {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('token') ?? '';
}

export function PasswordResetRoundTrip() {
    // Read the URL once, at mount. A reader who arrived from a real
    // reset email lands directly on step 2 with the token filled in —
    // which is exactly what the shipped route does.
    const [urlToken] = useState(tokenFromUrl);
    const [step, setStep] = useState<'request' | 'reset'>(urlToken ? 'reset' : 'request');

    return (
        <div class="demo-form-wide">
            <div class="demo-auth-tabs" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={step === 'request'}
                    class={`demo-auth-tab ${step === 'request' ? 'demo-auth-tab-active' : ''}`}
                    onClick={() => setStep('request')}
                >
                    1 · Request a link
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={step === 'reset'}
                    class={`demo-auth-tab ${step === 'reset' ? 'demo-auth-tab-active' : ''}`}
                    onClick={() => setStep('reset')}
                >
                    2 · Set a new password
                </button>
            </div>

            {step === 'request' ? <RequestStep /> : <ResetStep initialToken={urlToken} />}

            <div class="demo-callout demo-callout-info">
                <p class="demo-callout-title">The whole round trip</p>
                <ol>
                    <li>
                        User submits their address. <code>requestPasswordReset(email, appCode?)</code> →
                        {' '}<code>POST /auth/password/reset-request</code>. Answer: 200, always.
                    </li>
                    <li>
                        IF the address is registered, the server mails a single-use token as a link to
                        {' '}<code>{'{yourApp}'}/auth/reset?token=…</code>. Nothing about step 1's response
                        tells the caller whether this happened.
                    </li>
                    <li>
                        Your <code>/auth/reset</code> route reads <code>?token=</code> and calls
                        {' '}<code>resetPassword(token, newPassword)</code> → <code>POST /auth/password/reset</code>.
                    </li>
                    <li>
                        The token is consumed. No token pair comes back — the user signs in normally with
                        the new password.
                    </li>
                </ol>
                <p>
                    This demo's own <code>/auth/reset</code> route is wired to
                    {' '}<a href="/auth/forgot">the shipped flow component</a>, so a real reset email for
                    this deployment lands there rather than here.
                </p>
            </div>
        </div>
    );
}

/* ───────────────────────── Step 1 — request ─────────────────────── */

function RequestStep() {
    const request = useRequestPasswordReset();
    const [email, setEmail] = useState('');
    // Defaults to the demo's configured app code so the value is real
    // rather than invented. `appCode` is optional: it only selects a
    // per-app email template server-side.
    const [appCode, setAppCode] = useState(demoConfig.appCode);
    const [sent, setSent] = useState<{ email: string; appCode: string } | null>(null);

    const state = callStateOf(request);

    const submit = async (e: Event) => {
        e.preventDefault();
        if (!email.trim()) return;
        const args = { email: email.trim(), appCode: appCode.trim() || undefined };
        try {
            await request.run(args);
            setSent({ email: args.email, appCode: args.appCode ?? '(omitted)' });
        } catch {
            // `run()` re-throws so callers can await it; the hook has
            // already captured the Error into `request.error`, which is
            // what the UI renders. Swallow here to avoid an unhandled
            // rejection — do NOT clear the error.
            setSent(null);
        }
    };

    return (
        <section class="demo-card">
            <div class="demo-step-head">
                <h2 style={{ margin: 0 }}>Step 1 — request a reset link</h2>
                <span class="demo-state" data-state={state}>{state}</span>
            </div>
            <p class="demo-step-endpoint">POST {demoConfig.apiBaseUrl}/auth/password/reset-request</p>

            <form onSubmit={submit} novalidate>
                <div class="demo-field">
                    <label class="demo-field-label" for="prrt-email">Email</label>
                    <div class="demo-field-input">
                        <input
                            id="prrt-email"
                            class="vauth-input"
                            type="email"
                            autocomplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
                        />
                    </div>
                    <p class="demo-hint">
                        Safe to try with{' '}
                        <button
                            type="button"
                            class="vauth-btn vauth-btn-ghost vauth-btn-sm"
                            onClick={() => setEmail(NONEXISTENT_ADDRESS)}
                        >
                            an address that cannot exist
                        </button>
                        {' '}— that is the whole point of the response below.
                    </p>
                </div>
                <div class="demo-field">
                    <label class="demo-field-label" for="prrt-appcode">App code <span class="demo-text-secondary">(optional)</span></label>
                    <div class="demo-field-input">
                        <input
                            id="prrt-appcode"
                            class="vauth-input"
                            type="text"
                            value={appCode}
                            onInput={(e) => setAppCode((e.target as HTMLInputElement).value)}
                        />
                    </div>
                    <p class="demo-hint">
                        Second argument to <code>requestPasswordReset</code>. Selects which app's email
                        template + link base the server uses. Omit it and the deployment default applies.
                    </p>
                </div>
                <div class="demo-form-actions">
                    <button type="submit" class="vauth-btn vauth-btn-primary" disabled={request.loading || !email.trim()}>
                        {request.loading ? 'Sending…' : 'Request reset link'}
                    </button>
                    {!request.isIdle && (
                        <button
                            type="button"
                            class="vauth-btn vauth-btn-ghost"
                            onClick={() => { request.reset(); setSent(null); }}
                        >
                            Reset state
                        </button>
                    )}
                </div>
            </form>

            {state === 'success' && sent && (
                <div class="demo-callout demo-callout-ok">
                    <p class="demo-callout-title">200 OK — and it says nothing about the account</p>
                    <p>
                        <strong>This is the same response you would get for a real, registered address.</strong>
                        {' '}The server answers identically either way, on purpose: a reset form that
                        answered differently would be a free account-existence oracle — type an address,
                        learn whether that person has an account here. So the endpoint resolves to
                        {' '}<code>void</code>. There is no payload to inspect, because any payload would
                        leak the thing being protected.
                    </p>
                    <p>
                        What actually happened is invisible from here: <em>if</em> the address is
                        registered, a mail went out carrying a single-use token; if it is not, nothing was
                        sent. Your UI must say "if that address has an account, we've sent a link" — never
                        "check your email", which quietly asserts the account exists.
                    </p>
                    <dl class="demo-kv">
                        <dt>method</dt><dd><code>client.account.requestPasswordReset(email, appCode?)</code></dd>
                        <dt>email</dt><dd><code>{sent.email}</code></dd>
                        <dt>appCode</dt><dd><code>{sent.appCode}</code></dd>
                        <dt>resolved</dt><dd><code>undefined</code> (the call returns <code>Promise&lt;void&gt;</code>)</dd>
                    </dl>
                </div>
            )}

            {state === 'error' && request.error && (
                <div class="demo-callout demo-callout-err">
                    <p class="demo-callout-title">Error — and it is still not "no such account"</p>
                    <p><code>{request.error.message}</code></p>
                    <p>
                        An error here means the call did not complete: the server was unreachable, the
                        address was rejected as malformed, or a rate limit fired. None of those are a
                        statement about whether the account exists. Render it as a failure to send, not
                        as a failed lookup.
                    </p>
                </div>
            )}
        </section>
    );
}

/* ───────────────────────── Step 2 — reset ───────────────────────── */

function ResetStep(props: { initialToken: string }) {
    const reset = useResetPassword();
    const [token, setToken] = useState(props.initialToken);
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    // Client-side complaints are kept separate from `reset.error` so the
    // demo can show WHICH side rejected the submission. Conflating them
    // is how a UI ends up blaming the server for its own validation.
    const [localError, setLocalError] = useState<string | null>(null);

    const state = callStateOf(reset);

    const submit = async (e: Event) => {
        e.preventDefault();
        setLocalError(null);
        if (!token.trim()) {
            setLocalError('No token. It comes from the ?token= parameter of the emailed link — this form cannot invent one.');
            return;
        }
        if (!password) {
            setLocalError('Enter a new password.');
            return;
        }
        if (password !== confirm) {
            setLocalError('The two passwords do not match. Checked here, not on the server — the server never sees the confirmation field.');
            return;
        }
        try {
            await reset.run({ token: token.trim(), newPassword: password });
            setPassword('');
            setConfirm('');
        } catch {
            // Captured into `reset.error`; see the note in RequestStep.
        }
    };

    return (
        <section class="demo-card">
            <div class="demo-step-head">
                <h2 style={{ margin: 0 }}>Step 2 — set the new password</h2>
                <span class="demo-state" data-state={state}>{state}</span>
            </div>
            <p class="demo-step-endpoint">POST {demoConfig.apiBaseUrl}/auth/password/reset</p>

            {props.initialToken ? (
                <div class="demo-callout demo-callout-info">
                    <p>
                        Token pre-filled from this page's <code>?token=</code> parameter — the same read
                        your <code>/auth/reset</code> route performs.
                    </p>
                </div>
            ) : (
                <div class="demo-callout demo-callout-info">
                    <p>
                        No <code>?token=</code> in the URL, so the field is empty. Paste a token from a
                        reset email, or open this page as
                        {' '}<code>/flows/password-reset-round-trip?token=…</code> to see the pre-filled
                        path. <strong>The token is single-use</strong>: a second submit of the same value
                        fails even though the first succeeded.
                    </p>
                </div>
            )}

            <form onSubmit={submit} novalidate>
                <div class="demo-field">
                    <label class="demo-field-label" for="prrt-token">Reset token</label>
                    <div class="demo-field-input">
                        <input
                            id="prrt-token"
                            class="vauth-input"
                            type="text"
                            placeholder="from the ?token= parameter"
                            value={token}
                            onInput={(e) => setToken((e.target as HTMLInputElement).value)}
                        />
                    </div>
                </div>
                <div class="demo-field-row">
                    <div class="demo-field">
                        <label class="demo-field-label" for="prrt-pw">New password</label>
                        <div class="demo-field-input">
                            <input
                                id="prrt-pw"
                                class="vauth-input"
                                type="password"
                                autocomplete="new-password"
                                value={password}
                                onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
                            />
                        </div>
                    </div>
                    <div class="demo-field">
                        <label class="demo-field-label" for="prrt-pw2">Confirm</label>
                        <div class="demo-field-input">
                            <input
                                id="prrt-pw2"
                                class="vauth-input"
                                type="password"
                                autocomplete="new-password"
                                value={confirm}
                                onInput={(e) => setConfirm((e.target as HTMLInputElement).value)}
                            />
                        </div>
                    </div>
                </div>
                <div class="demo-form-actions">
                    <button type="submit" class="vauth-btn vauth-btn-primary" disabled={reset.loading}>
                        {reset.loading ? 'Setting…' : 'Set new password'}
                    </button>
                    {!reset.isIdle && (
                        <button
                            type="button"
                            class="vauth-btn vauth-btn-ghost"
                            onClick={() => { reset.reset(); setLocalError(null); }}
                        >
                            Reset state
                        </button>
                    )}
                </div>
            </form>

            {localError && (
                <div class="demo-callout demo-callout-warn">
                    <p class="demo-callout-title">Rejected here, before the request</p>
                    <p>{localError}</p>
                </div>
            )}

            {state === 'success' && (
                <div class="demo-callout demo-callout-ok">
                    <p class="demo-callout-title">Password changed</p>
                    <p>
                        <strong>You are not signed in.</strong> This call returns no token pair — changing
                        a credential is not establishing a session, and treating it as one is how a reset
                        page ends up "logging in" whoever holds a link from someone else's inbox. Send the
                        user to sign-in: <a href="/flows/complete-login-flow">the login flow</a> or
                        {' '}<a href="/login">this demo's real sign-in page</a>.
                    </p>
                    <p>
                        The token is now spent. Submitting it again lands in the error state below, which
                        is the correct behaviour and not a regression.
                    </p>
                </div>
            )}

            {state === 'error' && reset.error && (
                <div class="demo-callout demo-callout-err">
                    <p class="demo-callout-title">The server rejected it</p>
                    <p><code>{reset.error.message}</code></p>
                    <p>
                        Four distinct causes arrive through this one path, and the message is the only
                        thing separating them: the token is <strong>unknown</strong> (never issued, or
                        mistyped), <strong>already consumed</strong> (single-use — a second submit of a
                        token that worked), <strong>expired</strong>, or the new password was
                        {' '}<strong>rejected by the server's policy</strong>. Strength rules live on the
                        server, so a weak password fails HERE rather than in the form above.
                    </p>
                    <p>
                        Show the message; offer a link back to step 1. A dead token is recoverable only
                        by requesting a new one.
                    </p>
                </div>
            )}
        </section>
    );
}
