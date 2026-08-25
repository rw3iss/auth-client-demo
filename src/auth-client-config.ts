/**
 * Single AuthClient instance shared by the entire demo site.
 *
 * Configurable via Vite env vars (build-time, not runtime — Vite
 * inlines `import.meta.env.VITE_*` at build):
 *   - `VITE_AUTH_SERVER_URL` — auth-server origin (e.g.
 *     `https://auth.rw3iss.com`); `/api/v1` is appended.
 *   - `VITE_AUTH_APP_CODE` — defaults to "auth-client-demo"
 *
 * Default origin is chosen by build mode so that a forgotten env
 * doesn't accidentally point the live site at localhost:
 *
 *   - PROD build (`npm run build`)  → https://auth.rw3iss.com
 *   - DEV build (`npm run dev`)     → http://localhost:8080
 *
 * `.env.production` and `.env.development` set the env var explicitly
 * so the mode-default only fires as a safety net.
 */
import { createAuthClient } from '@rw3iss/auth-client';
import type { ProviderIdentity } from '@rw3iss/auth-client/preact';

const isProd = import.meta.env.PROD;
const defaultServerUrl = isProd ? 'https://auth.rw3iss.com' : 'http://localhost:8080';

const serverUrl = import.meta.env.VITE_AUTH_SERVER_URL || defaultServerUrl;
const apiBaseUrl = `${serverUrl.replace(/\/+$/, '')}/api/v1`;
const appCode = import.meta.env.VITE_AUTH_APP_CODE || 'auth-client-demo';

// `bootstrap: 'auto'` so the AuthClient actively confirms session
// validity against /auth/me on mount — the demo gates the index on
// auth state, so a cached-but-revoked token MUST be detected before
// we render the catalog. The fetch is fire-and-forget; UI shows a
// short "Loading…" state until ready resolves.
export const auth = createAuthClient({
    apiBaseUrl,
    appCode,
    bootstrap: 'auto',
});

export const demoConfig = { apiBaseUrl, appCode };

/* ───── Provider identity — who this deployment claims to be ─────────
 *
 * ONE PROVIDER PER AUTH-SERVER INSTALLATION. A deployment publishes its
 * own identity at `GET {apiBaseUrl}/provider` (mirrored at
 * `/.well-known/auth-provider`), and the SDK fetches it once per
 * AuthClient. So the *normal* configuration path is server-side: brand
 * the auth-server, and every consumer picks it up with no client code.
 *
 * THIS DEMO TAKES THE OTHER PATH, on purpose:
 *
 *   1. `auth.rw3iss.com` is a shared deployment this repo does not own,
 *      and as of this writing it does not serve `/provider` yet
 *      (404 → the SDK degrades to a generic "Sign in").
 *   2. Even once it does, the demo is not a real tenant. Branding it as
 *      an actual organisation would misrepresent that organisation.
 *
 * So the host supplies the identity itself. `ProviderIdentityProvider`
 * (see infra/AppShell.tsx) hands it to the whole tree, which SKIPS THE
 * FETCH ENTIRELY — the documented fast path for an embedded widget or a
 * page that already knows who the provider is.
 *
 * Set `VITE_PROVIDER_FROM_SERVER=1` to drop the override and watch the
 * SDK resolve from the server instead (today: nothing published → the
 * generic label, which is the honest render, not a bug).
 */

/** Same-origin asset. Published identities SHOULD carry an absolute URL
 *  — the icon is rendered on OTHER origins — so resolve it against the
 *  current origin when there is one. */
const providerIconUrl =
    typeof window !== 'undefined'
        ? new URL('/provider-icon.svg', window.location.origin).href
        : '/provider-icon.svg';

/**
 * The fictional organisation this demo deployment brands itself as.
 * Generic on purpose — swap the five display fields for your own and
 * nothing else in the app changes.
 */
export const demoProvider: ProviderIdentity = {
    slug: 'test-org-name',
    name: 'Test Organization Name',
    shortName: 'TestOrgName',
    iconUrl: providerIconUrl,
    backgroundColor: '#4f46e5',
    color: '#ffffff',
    issuer: serverUrl.replace(/\/+$/, ''),
    // What this deployment ACTUALLY supports. The UI renders only what
    // is listed here — a "Sign in with X" button for a method the
    // server can't complete is a dead button. `fedcm` is included
    // because the /login page demonstrates the FedCM affordance; drop
    // it and that section disappears rather than lying.
    methods: ['password', 'oidc', 'fedcm'],
};

/**
 * The identity handed to `<ProviderIdentityProvider>`. `null` means
 * "resolve from the server" — components then fetch once via the
 * AuthClient and fall back to a generic label if that fails.
 */
export const providerOverride: ProviderIdentity | null =
    import.meta.env.VITE_PROVIDER_FROM_SERVER ? null : demoProvider;
