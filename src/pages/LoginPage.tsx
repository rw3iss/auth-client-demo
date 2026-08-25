import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { LoginForm, MagicLinkRequestForm } from '@rw3iss/auth-client/preact/ui/forms';
import {
    ProviderBranding,
    ProviderIcon,
    SignInWithProvider,
    SsoButtonGroup,
    fitForWidth,
} from '@rw3iss/auth-client/preact/ui/atoms';
import {
    providerDisplayName,
    providerSupportsMethod,
    useAppPolicy,
    useAuthReady,
    useIsAuthenticated,
    useProvider,
} from '@rw3iss/auth-client/preact';
import type { ProviderAuthMethod, ProviderIdentity } from '@rw3iss/auth-client/preact';
import { demoConfig, demoProvider } from '../auth-client-config.js';
import { AuthShell } from '../infra/AuthShell.js';
import { CodeSnippet } from '../infra/CodeSnippet.js';

/**
 * /login — the working sign-in page AND the demo of every sign-in
 * approach the SDK ships.
 *
 * Two halves, deliberately separated:
 *
 *   1. THE REAL CARD (top) — a functioning sign-in card for this
 *      deployment: the provider mark, the federated button, the
 *      password form, the email-link form, third-party SSO. Everything
 *      here is gated on what the provider says it supports, so the card
 *      never offers a method that cannot complete.
 *
 *   2. THE LAB (below) — every option of every provider component,
 *      side by side, each labelled with the code that produces it.
 *
 * The lab renders for signed-in visitors too. Only the card is
 * guest-gated: a demo you can't look at once you have an account is a
 * demo with a bug.
 *
 * Identity source: this page reads whatever <ProviderIdentityProvider>
 * supplies (see infra/AppShell.tsx + auth-client-config.ts). The lab
 * prints `source` so it is never ambiguous which path is live.
 */

/** Methods the LAB lets you toggle. Not the full open union — these are
 *  the three a sign-in page can actually render an affordance for. */
const TOGGLEABLE_METHODS: ProviderAuthMethod[] = ['password', 'oidc', 'fedcm'];

export function LoginPage() {
    return (
        <div class="demo-login-page">
            <SignInCard />
            <ProviderLab />
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════════════
 * 1. The real sign-in card
 * ═══════════════════════════════════════════════════════════════════ */

function SignInCard() {
    const location = useLocation();
    const ready = useAuthReady();
    const authed = useIsAuthenticated();
    const { policy } = useAppPolicy(demoConfig.appCode);
    const { provider } = useProvider();
    const [mode, setMode] = useState<'password' | 'magic-link'>('password');
    const [federatedNote, setFederatedNote] = useState<string | null>(null);

    // Once auth resolves and the user is signed in, send them to the
    // index — but only from the card. The lab below stays put.
    useEffect(() => {
        if (ready && authed) location.route('/');
    }, [ready, authed]);

    const allowedDomains: string[] = policy?.allowed_email_domains ?? [];
    const ssoMethods: string[] = (policy?.allowed_auth_methods ?? []).filter(
        (m: string) => m !== 'password',
    );

    // Render only what the provider declares. `providerSupportsMethod`
    // is PERMISSIVE on unknown — an identity with no `methods` returns
    // true for everything, so a failed fetch can never hide the only
    // way into the app.
    const hasPassword = providerSupportsMethod(provider, 'password');
    const hasFederated = providerSupportsMethod(provider, ['oidc', 'fedcm']);
    const name = providerDisplayName(provider) || 'this deployment';

    if (ready && authed) {
        return (
            <AuthShell>
                <p>
                    You're already signed in.{' '}
                    <a href="/">Back to demo →</a>
                </p>
                <p class="demo-text-secondary">
                    The component lab below still renders — scroll on.
                </p>
            </AuthShell>
        );
    }

    return (
        <AuthShell>
            <header class="demo-auth-header">
                {/* The provider mark: who is this password going to? */}
                <ProviderBranding
                    size="lg"
                    as="h1"
                    tagline={`Sign in to continue to ${demoConfig.appCode}`}
                />
                {allowedDomains.length > 0 && (
                    <p class="demo-auth-hint">
                        This demo is restricted to{' '}
                        <strong>{allowedDomains.map((d: string) => '@' + d).join(', ')}</strong>{' '}
                        emails.
                    </p>
                )}
            </header>

            {hasFederated && (
                <>
                    <SignInWithProvider
                        onClick={() =>
                            setFederatedNote(
                                `This is where the OIDC authorize redirect starts. ${name} publishes no OIDC endpoints on this deployment yet, so the demo stops here rather than sending you to a 404.`,
                            )
                        }
                    />
                    {federatedNote && (
                        <p class="demo-hint" role="status">
                            {federatedNote}
                        </p>
                    )}
                    {hasPassword && (
                        <div class="vauth-divider" role="separator">
                            <span>or with email</span>
                        </div>
                    )}
                </>
            )}

            {hasPassword ? (
                <>
                    <div class="demo-auth-tabs" role="tablist">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'password'}
                            class={`demo-auth-tab ${mode === 'password' ? 'demo-auth-tab-active' : ''}`}
                            onClick={() => setMode('password')}
                        >
                            Password
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'magic-link'}
                            class={`demo-auth-tab ${mode === 'magic-link' ? 'demo-auth-tab-active' : ''}`}
                            onClick={() => setMode('magic-link')}
                        >
                            Email link
                        </button>
                    </div>
                    {mode === 'password' ? (
                        <LoginForm
                            // The form renders <ProviderBranding> itself by
                            // default; the header above already carries the
                            // mark, so opt out here rather than print it twice.
                            branding={false}
                            aboveForm={
                                ssoMethods.length > 0 ? (
                                    <>
                                        <SsoButtonGroup
                                            redirectUrl={
                                                typeof window !== 'undefined'
                                                    ? `${window.location.origin}/flows/complete-sso-callback-flow`
                                                    : '/'
                                            }
                                            allowedAuthMethods={ssoMethods}
                                        />
                                        <div class="vauth-divider" role="separator">
                                            <span>or with email</span>
                                        </div>
                                    </>
                                ) : null
                            }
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
                </>
            ) : (
                <p class="demo-hint">
                    {name} does not declare <code>password</code> among its supported methods, so
                    this card renders no password form. Nothing is hidden — there is simply nothing
                    to offer.
                </p>
            )}
        </AuthShell>
    );
}

/* ═══════════════════════════════════════════════════════════════════
 * 2. The lab
 * ═══════════════════════════════════════════════════════════════════ */

function ProviderLab() {
    return (
        <section class="demo-login-lab">
            <header class="demo-page-header-row">
                <div>
                    <h2>Every sign-in approach, with the code</h2>
                    <p class="demo-panel-desc">
                        One auth-server installation IS the provider — there is no provider list to
                        pick from, only one identity to brand with and gate on. Everything below
                        reads that single identity.
                    </p>
                </div>
            </header>

            <ResolvedIdentity />
            <FederatedSection />
            <ResponsiveSection />
            <GatingSection />
            <PasswordSection />
            <FedCmSection />
        </section>
    );
}

/* ───── 0. Where the identity came from ───────────────────────────── */

function ResolvedIdentity() {
    const { provider, loading, error, source } = useProvider();
    const [server, setServer] = useState<{ status: string; body: string } | null>(null);

    // What does the SERVER publish, independently of the host override?
    // Fetched raw so the two answers can be compared side by side.
    useEffect(() => {
        let cancelled = false;
        const url = `${demoConfig.apiBaseUrl}/provider`;
        fetch(url)
            .then(async (r) => {
                const text = await r.text();
                if (cancelled) return;
                setServer({ status: `HTTP ${r.status}`, body: text.slice(0, 600) });
            })
            .catch((e: unknown) => {
                if (cancelled) return;
                setServer({ status: 'network error', body: String(e) });
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const sourceExplained: Record<typeof source, string> = {
        override: 'host-supplied via <ProviderIdentityProvider> — no network request was made',
        server: 'fetched once from the auth-server and cached in the SDK',
        fallback: 'nothing resolved — UNKNOWN_PROVIDER, so components render a generic "Sign in"',
    };

    return (
        <Case
            title="0 · Which identity is live, and where it came from"
            description="useProvider() reports the identity AND its source. The source is not cosmetic: an override skips the fetch entirely, which is the whole point of the prop."
            code={`import { useProvider } from '@rw3iss/auth-client/preact';

const { provider, loading, error, source } = useProvider();
// source: 'override' | 'server' | 'fallback'
// provider is NEVER null — it degrades to UNKNOWN_PROVIDER.`}
        >
            <div class="demo-cols-2">
                <div>
                    <div class="demo-field-label">Resolved by the SDK</div>
                    <p class="demo-text-secondary">
                        <code>source: {source}</code> — {sourceExplained[source]}
                        {loading && ' (still loading)'}
                        {error && ` (non-fatal error: ${error.message})`}
                    </p>
                    <pre class="demo-snippet-code">
                        <code>{JSON.stringify(provider, null, 2)}</code>
                    </pre>
                </div>
                <div>
                    <div class="demo-field-label">
                        Published by the server — <code>GET {demoConfig.apiBaseUrl}/provider</code>
                    </div>
                    <p class="demo-text-secondary">
                        Public, CORS <code>*</code>, mirrored at{' '}
                        <code>/.well-known/auth-provider</code>. When a deployment serves this, no
                        client configuration is needed at all.
                    </p>
                    <pre class="demo-snippet-code">
                        <code>{server ? `${server.status}\n\n${server.body}` : 'fetching…'}</code>
                    </pre>
                    <p class="demo-hint">
                        A 404 (or a CORS block, when you run this demo from a different origin than
                        the server allows) both mean the same thing: this deployment publishes no
                        identity yet. That is not a failure of the page — it is exactly why the
                        column on the left says <code>override</code>. The SDK never throws here; it
                        degrades to the host value, then to a generic “Sign in”.
                    </p>
                </div>
            </div>
        </Case>
    );
}

/* ───── 1. SignInWithProvider — the federated path ────────────────── */

function FederatedSection() {
    const discoveryUrl = `${demoProvider.issuer}/.well-known/openid-configuration`;
    return (
        <>
            <Case
                title="1 · SignInWithProvider — variant"
                description="The federated (OIDC) entry point, for a THIRD-PARTY app whose users sign in through this auth-server. `color` uses the identity's own backgroundColor/color; `outline` is neutral; `dark` matches the SSO dark buttons. Default is `color` — and it falls back to outline styling when the server published no colors."
                code={`<SignInWithProvider variant="color" />   {/* default */}
<SignInWithProvider variant="outline" />
<SignInWithProvider variant="dark" />`}
            >
                <div class="demo-provider-row">
                    <Specimen label='variant="color" (default)'>
                        <SignInWithProvider variant="color" />
                    </Specimen>
                    <Specimen label='variant="outline"'>
                        <SignInWithProvider variant="outline" />
                    </Specimen>
                    <Specimen label='variant="dark"'>
                        <SignInWithProvider variant="dark" />
                    </Specimen>
                </div>
            </Case>

            <Case
                title="1b · size"
                description="Three sizes; the icon scales with them (16 / 20 / 24px)."
                code={`<SignInWithProvider size="sm" />
<SignInWithProvider size="md" />   {/* default */}
<SignInWithProvider size="lg" />`}
            >
                <div class="demo-provider-row">
                    <Specimen label='size="sm"'>
                        <SignInWithProvider size="sm" />
                    </Specimen>
                    <Specimen label='size="md" (default)'>
                        <SignInWithProvider size="md" />
                    </Specimen>
                    <Specimen label='size="lg"'>
                        <SignInWithProvider size="lg" />
                    </Specimen>
                </div>
            </Case>

            <Case
                title="1c · iconOnly, shortName, label"
                description={`iconOnly and shortName FORCE a label mode regardless of available width. iconOnly is still fully labelled for screen readers — the accessible name stays "Sign in with ${demoProvider.name}" and the icon is decorative. \`label\` replaces the text outright; the accessible name follows it.`}
                code={`<SignInWithProvider />                          {/* full name */}
<SignInWithProvider shortName />                {/* "${demoProvider.shortName}" */}
<SignInWithProvider iconOnly />                 {/* icon; aria-label intact */}
<SignInWithProvider label="Continue with work account" />`}
            >
                <div class="demo-provider-row">
                    <Specimen label="default (full name)">
                        <SignInWithProvider />
                    </Specimen>
                    <Specimen label="shortName">
                        <SignInWithProvider shortName />
                    </Specimen>
                    <Specimen label="iconOnly" narrow>
                        <SignInWithProvider iconOnly />
                    </Specimen>
                    <Specimen label="custom label">
                        <SignInWithProvider label="Continue with work account" />
                    </Specimen>
                </div>
            </Case>

            <Case
                title="1d · button vs link, and where the click goes"
                description={
                    'With no `href` it is a <button> and you own the onClick. With `href` it is an <a> — point it at the authorize URL you discovered from the issuer. `target="_blank"` adds rel="noopener noreferrer" automatically. `loading` renders a busy state (aria-busy + disabled) while the redirect is in flight.'
                }
                code={`{/* button — you drive the redirect */}
<SignInWithProvider onClick={() => startOidc()} />

{/* anchor — straight to the authorize endpoint */}
<SignInWithProvider href={authorizeUrl} />

{/* busy while redirecting */}
<SignInWithProvider loading />`}
            >
                <div class="demo-provider-row">
                    <Specimen label="onClick (button)">
                        <SignInWithProvider onClick={() => alert('startOidc() would run here')} />
                    </Specimen>
                    <Specimen label="href (anchor)">
                        <SignInWithProvider href={discoveryUrl} target="_blank" />
                    </Specimen>
                    <Specimen label="loading">
                        <SignInWithProvider loading />
                    </Specimen>
                </div>
                <p class="demo-hint">
                    The anchor above points at this deployment's OIDC{' '}
                    <strong>discovery document</strong> (<code>{discoveryUrl}</code>) rather than a
                    hand-written authorize path — the authorize endpoint is a field inside that
                    document, not something to guess. On <code>{demoProvider.issuer}</code> it
                    returns 404 today: the OIDC surface is not published yet. Saying so beats
                    shipping a button that looks live and isn't.
                </p>
            </Case>
        </>
    );
}

/* ───── 2. Responsive behaviour ───────────────────────────────────── */

function ResponsiveSection() {
    const widths = [280, 190, 150, 110];
    return (
        <>
            <Case
                title="2 · Responsive labelling — a CONTAINER query, not a media query"
                description="The server says what the short name IS; the client decides WHEN to use it, because only the client knows how much room it has. And the room that matters is the button's container — this button usually sits in a narrow embedded widget, not on a narrow screen, so a viewport media query would answer the wrong question. Below 200px the label swaps to the short name; below 120px it disappears and the accessible name carries it."
                code={`{/* Nothing to configure — the wrapper is a size container. */}
<div style="width: 150px">
  <SignInWithProvider />   {/* renders "${demoProvider.shortName}" */}
</div>`}
            >
                <div class="demo-provider-widths">
                    {widths.map((w) => (
                        <div key={w} class="demo-provider-width" style={{ width: `${w}px` }}>
                            <SignInWithProvider />
                            <span class="demo-provider-width-label">
                                {w}px → {fitForWidth(w)}
                            </span>
                        </div>
                    ))}
                </div>
                <div class="demo-provider-resize">
                    <div class="demo-field-label">Drag the corner ↘ to resize</div>
                    <div class="demo-provider-resize-box">
                        <SignInWithProvider />
                    </div>
                </div>
            </Case>

            <Case
                title="2b · fitForWidth + custom breakpoints"
                description="`fitForWidth(width, breakpoints?)` is the same pure function the measured path uses, exported so the thresholds are testable without a DOM. Passing custom `breakpoints` switches the component off the CSS path onto a ResizeObserver — CSS cannot read a runtime value — and the container rules are scoped to `:not([data-fit])` so the two mechanisms can never fight. `responsive={false}` pins the full label."
                code={`import { fitForWidth } from '@rw3iss/auth-client/preact/ui/atoms';

fitForWidth(280)  // 'full'
fitForWidth(150)  // 'short'
fitForWidth(110)  // 'icon'

<SignInWithProvider breakpoints={{ short: 320, icon: 200 }} />
<SignInWithProvider responsive={false} />`}
            >
                <div class="demo-provider-row">
                    <Specimen label="breakpoints={{ short: 320, icon: 200 }} at 280px">
                        <div style={{ width: '280px' }}>
                            <SignInWithProvider breakpoints={{ short: 320, icon: 200 }} />
                        </div>
                    </Specimen>
                    <Specimen label="responsive={false} at 150px">
                        <div style={{ width: '150px' }}>
                            <SignInWithProvider responsive={false} />
                        </div>
                    </Specimen>
                </div>
            </Case>
        </>
    );
}

/* ───── 3. Method gating ──────────────────────────────────────────── */

function GatingSection() {
    const [methods, setMethods] = useState<ProviderAuthMethod[]>([...TOGGLEABLE_METHODS]);
    const [declare, setDeclare] = useState(true);

    const identity: ProviderIdentity = useMemo(() => {
        const next: ProviderIdentity = { ...demoProvider };
        if (declare) next.methods = methods;
        else delete next.methods;
        return next;
    }, [methods, declare]);

    const toggle = (m: ProviderAuthMethod) =>
        setMethods((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

    const federatedRenders = providerSupportsMethod(identity, ['oidc', 'fedcm']);

    return (
        <Case
            title="3 · Only render what works"
            description="If the server declares `methods` and none of the required ones is among them, SignInWithProvider renders NOTHING. A dead “Sign in with X” is a support ticket. But absent `methods` means UNKNOWN, not “nothing” — the gate OPENS, because a fetch failure must never lock everyone out. Toggle the checkboxes and watch the button appear and disappear."
            code={`{/* default: requires oidc OR fedcm */}
<SignInWithProvider provider={identity} />

{/* require a specific method */}
<SignInWithProvider provider={identity} requireMethod="fedcm" />

{/* never gate (you know it works) */}
<SignInWithProvider provider={identity} requireMethod={false} />`}
        >
            <div class="demo-provider-gating">
                <div class="demo-provider-gating-controls">
                    <label class="demo-toggle">
                        <input
                            type="checkbox"
                            checked={declare}
                            onChange={(e) => setDeclare((e.target as HTMLInputElement).checked)}
                        />
                        <span>
                            server declares a <code>methods</code> list
                        </span>
                    </label>
                    {TOGGLEABLE_METHODS.map((m) => (
                        <label key={m} class="demo-toggle">
                            <input
                                type="checkbox"
                                disabled={!declare}
                                checked={methods.includes(m)}
                                onChange={() => toggle(m)}
                            />
                            <code>{m}</code>
                        </label>
                    ))}
                    <p class="demo-text-secondary">
                        methods:{' '}
                        <code>
                            {declare ? JSON.stringify(methods) : 'undefined (unknown → permissive)'}
                        </code>
                    </p>
                </div>
                <div class="demo-provider-row">
                    <Specimen label={`default gate → ${federatedRenders ? 'renders' : 'renders nothing'}`}>
                        <SignInWithProvider provider={identity} />
                    </Specimen>
                    <Specimen
                        label={`requireMethod="fedcm" → ${
                            providerSupportsMethod(identity, 'fedcm') ? 'renders' : 'renders nothing'
                        }`}
                    >
                        <SignInWithProvider provider={identity} requireMethod="fedcm" />
                    </Specimen>
                    <Specimen label="requireMethod={false} → always renders">
                        <SignInWithProvider provider={identity} requireMethod={false} />
                    </Specimen>
                </div>
            </div>
        </Case>
    );
}

/* ───── 4. Password + branding ────────────────────────────────────── */

function PasswordSection() {
    return (
        <>
            <Case
                title="4 · The password form, branded"
                description="LoginForm renders <ProviderBranding> at the top by DEFAULT. That is not decoration: a user handing over a password should be able to see who they are handing it to. It renders nothing when there is neither icon nor name, so it never reserves empty space for an identity that failed to resolve. Pass branding={false} when the surrounding page already carries the mark (which is what the card at the top of this page does)."
                code={`import { LoginForm } from '@rw3iss/auth-client/preact/ui/forms';

<LoginForm />                    {/* branded header, on by default */}
<LoginForm branding={false} />   {/* page already shows the mark */}`}
            >
                <div class="demo-form-medium">
                    <LoginForm forgotPasswordHref="/auth/forgot" />
                </div>
            </Case>

            <Case
                title="4b · ProviderBranding — layout, size, tagline"
                description="The mark on its own. `stacked` (default) centres icon over name; `inline` sits them side by side. `as` picks the element for the name — default `span`, because a form header is rarely the page's heading."
                code={`import { ProviderBranding } from '@rw3iss/auth-client/preact/ui/atoms';

<ProviderBranding size="lg" as="h1" tagline="Sign in to continue" />
<ProviderBranding layout="inline" size="sm" />
<ProviderBranding shortName showName={false} />`}
            >
                <div class="demo-provider-row">
                    <Specimen label='size="lg" as="h1" tagline'>
                        <ProviderBranding size="lg" as="h1" tagline="Sign in to continue" />
                    </Specimen>
                    <Specimen label='layout="inline" size="sm"'>
                        <ProviderBranding layout="inline" size="sm" />
                    </Specimen>
                    <Specimen label="shortName">
                        <ProviderBranding shortName />
                    </Specimen>
                    <Specimen label="showName={false}" narrow>
                        <ProviderBranding showName={false} />
                    </Specimen>
                </div>
            </Case>

            <Case
                title="4c · ProviderIcon — and what happens when the icon 404s"
                description="Two deliberate degrades: no iconUrl → a monogram from the name; the image fails to load → the SAME monogram, swapped in on the error event. A broken-image glyph inside a sign-in button is worse than no icon, and neither is worth losing the button over."
                code={`import { ProviderIcon } from '@rw3iss/auth-client/preact/ui/atoms';

<ProviderIcon size={40} />
<ProviderIcon size={40} radius={999} />   {/* circle */}

{/* no iconUrl → monogram from the name */}
<ProviderIcon provider={{ slug: 'test-org-name', name: 'Test Organization Name' }} />

{/* icon that never loads → the SAME monogram, on the error event */}
<ProviderIcon provider={{ ...identity, iconUrl: 'https://provider-icon.invalid/missing.svg' }} />`}
            >
                <div class="demo-provider-row">
                    <Specimen label="size 24 / 40 / 56" narrow>
                        <span class="demo-provider-icons">
                            <ProviderIcon size={24} />
                            <ProviderIcon size={40} />
                            <ProviderIcon size={56} />
                        </span>
                    </Specimen>
                    <Specimen label="radius={999}" narrow>
                        <ProviderIcon size={40} radius={999} />
                    </Specimen>
                    <Specimen label="no iconUrl → monogram" narrow>
                        <ProviderIcon
                            size={40}
                            provider={{ slug: demoProvider.slug, name: demoProvider.name }}
                        />
                    </Specimen>
                    <Specimen label="unreachable URL → monogram" narrow>
                        {/* `.invalid` is reserved (RFC 2606) and never
                            resolves, so this is a guaranteed load
                            failure — and an ASYNCHRONOUS one. A local
                            path that 404s instantly can beat the
                            component's error listener to the punch and
                            leave the broken-image glyph on screen. */}
                        <ProviderIcon
                            size={40}
                            provider={{
                                slug: demoProvider.slug,
                                name: demoProvider.name,
                                iconUrl: 'https://provider-icon.invalid/missing.svg',
                            }}
                        />
                    </Specimen>
                </div>
            </Case>
        </>
    );
}

/* ───── 5. FedCM ──────────────────────────────────────────────────── */

function FedCmSection() {
    const supported =
        typeof window !== 'undefined' && typeof (window as { IdentityCredential?: unknown }).IdentityCredential !== 'undefined';

    return (
        <Case
            title="5 · FedCM — browser-mediated, and honestly scoped"
            description="FedCM is a browser API, not a redirect. The BROWSER draws the account chooser, the page never sees the account list, and the identity provider serves a /.well-known/web-identity document plus a config endpoint. What it is not: silent cross-site SSO."
            code={`{/* Same component. Gate it on the method the server declares. */}
<SignInWithProvider requireMethod="fedcm" onClick={startFedCm} />

async function startFedCm() {
  if (!('IdentityCredential' in window)) return startOidcPopup();  // fallback
  const cred = await navigator.credentials.get({
    identity: { providers: [{ configURL, clientId }] },
  });
  // cred.token → verify server-side, exactly like an OIDC id_token.
}`}
        >
            <ul class="demo-fedcm-notes">
                <li>
                    <strong>Browser-mediated.</strong> The account chooser is chrome the page cannot
                    style, read, or fake. That is the point: the site learns nothing until the user
                    picks.
                </li>
                <li>
                    <strong>One tap — on first contact, and only then.</strong> The user still has
                    to tap. There is no version of this that signs someone in without an explicit
                    choice, and any UI copy implying otherwise is wrong.
                </li>
                <li>
                    <strong>Chrome and Edge only</strong> at present (Chromium 108+). Firefox and
                    Safari expose no <code>navigator.credentials.get({'{'} identity {'}'})</code>, so
                    a real integration keeps the popup / redirect OIDC flow as the fallback — not as
                    a degraded mode, as the path most users take.
                </li>
                <li>
                    <strong>Not silent, not cross-site SSO.</strong> FedCM exists because
                    third-party cookies are going away; it replaces one mechanism for
                    <em> user-initiated</em> federated sign-in. It does not carry a session between
                    unrelated sites on its own.
                </li>
                <li>
                    <strong>This browser:</strong>{' '}
                    <code>{supported ? 'IdentityCredential available' : 'no FedCM support — the popup fallback is what runs here'}</code>
                </li>
            </ul>
            <div class="demo-provider-row">
                <Specimen label='requireMethod="fedcm"'>
                    <SignInWithProvider
                        requireMethod="fedcm"
                        variant="outline"
                        label="Continue with FedCM"
                        onClick={() =>
                            alert(
                                supported
                                    ? 'navigator.credentials.get({ identity }) would run here.'
                                    : 'No FedCM in this browser — a real integration falls back to the OIDC popup.',
                            )
                        }
                    />
                </Specimen>
            </div>
        </Case>
    );
}

/* ═══════════════════════════════════════════════════════════════════
 * Lab chrome
 * ═══════════════════════════════════════════════════════════════════ */

/** One labelled example: prose, live render, and the code that made it. */
function Case(props: {
    title: string;
    description: string;
    code: string;
    children: ComponentChildren;
}) {
    return (
        <article class="demo-panel demo-provider-case">
            <header class="demo-panel-header">
                <div>
                    <h3 class="demo-panel-title">{props.title}</h3>
                    <p class="demo-panel-desc">{props.description}</p>
                </div>
            </header>
            <div class="demo-panel-body">
                <div class="demo-panel-stage" data-layout="default">
                    {props.children}
                </div>
                <CodeSnippet code={props.code} />
            </div>
        </article>
    );
}

/** A single specimen inside a stage — the render plus its exact props. */
function Specimen(props: { label: string; narrow?: boolean; children: ComponentChildren }) {
    return (
        <div class={`demo-specimen${props.narrow ? ' demo-specimen-narrow' : ''}`}>
            <div class="demo-specimen-stage">{props.children}</div>
            <code class="demo-specimen-label">{props.label}</code>
        </div>
    );
}
