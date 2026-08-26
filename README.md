# @rw3iss/auth-client-demo

📚 **Full documentation**: [auth-docs.rw3iss.com](https://auth-docs.rw3iss.com/playground/overview/)

Live demo + feature catalog for [`@rw3iss/auth-client`](https://github.com/rw3iss/auth-client) and its Preact UI components. Renders every atom, form, and end-to-end flow shipped by the SDK with a copy-paste code snippet next to each one.

Think of it as a Storybook for the auth SDK — but without Storybook. Just a small Preact app that serves as both the developer-facing reference and a continuously-exercised integration suite.

---

## What's in here

- **All built-in UI components** rendered live against a configurable auth server.
- **One feature, one page.** Each page mounts the component, shows the JSX needed to drop it into a real app, and surfaces a one-click copy button.
- **Three-column catalog** organized by tier:
  - **Atoms** — single-purpose primitives (gates, badges, SSO buttons).
  - **Forms** — multi-field views (LoginForm, ChangePasswordForm, etc.).
  - **Flows** — full-screen, multi-step compositions (CompleteLoginFlow, CompleteAccountSecurityFlow).
- **Cross-linked composition graph** — a flow page lists the forms/atoms it composes, each as a chip that jumps to that component's own page.
- **[`/login`](https://auth-demo.rw3iss.com/login) is the sign-in reference** — a working sign-in card on top, and below it every option of every provider-identity component, each labelled with the code that produces it. See [Provider identity](#provider-identity) below.

## Quickstart

```sh
npm install
npm run dev
```

Opens at `http://localhost:3010`.

Point the demo at an auth-server via env (defaults to `http://localhost:8080/api/v1`):

```sh
# .env.local
VITE_AUTH_SERVER_URL=https://auth.rw3iss.com
VITE_AUTH_APP_CODE=auth-client-demo
VITE_PROVIDER_FROM_SERVER=          # blank/unset = use the demo's own identity
```

The demo gracefully shows error states when the API is unreachable — every component renders its UI shell so you can inspect it offline.

---

## Provider identity

**One provider per auth-server installation.** The deployment *is* the OIDC provider — there is no
provider list to pick from, only one identity to brand with and gate on. A server publishes its own
identity at:

```
GET {apiBaseUrl}/provider              # primary
GET {origin}/.well-known/auth-provider # mirror
```

Both are public, CORS `*`, and return
`{ slug, name, shortName, iconUrl, backgroundColor, color, issuer, methods[] }`. When a deployment
serves that, **no client configuration is needed at all** — the SDK fetches it once per `AuthClient`
and every provider-aware component brands itself.

### What this demo does instead, and why

This demo **supplies the identity host-side** rather than reading it from the server:

1. `auth.rw3iss.com` is a shared deployment this repo does not own, and as of this writing it does
   not serve `/provider` (404 → the SDK degrades to a generic "Sign in").
2. The demo is not a real tenant. Branding it as an actual organisation would misrepresent that
   organisation.

So it brands itself as a fictional test organisation:

| Field | Value |
|---|---|
| `slug` | `test-org-name` |
| `name` | `Test Organization Name` |
| `shortName` | `TestOrgName` |
| `iconUrl` | `/provider-icon.svg` (in this repo — a neutral placeholder mark, not anyone's real logo) |
| `backgroundColor` / `color` | `#4f46e5` / `#ffffff` |
| `issuer` | whatever `VITE_AUTH_SERVER_URL` points at |
| `methods` | `['password', 'oidc', 'fedcm']` |

**Where it is configured:** `src/auth-client-config.ts` exports `demoProvider` (the identity) and
`providerOverride` (what actually gets used). `src/infra/AppShell.tsx` wraps the app in
`<ProviderIdentityProvider identity={providerOverride}>`, inside `<AuthProvider>`. That is the whole
wiring — every `SignInWithProvider` / `ProviderIcon` / `ProviderBranding` in the tree reads it and
**skips the network entirely**, which is the documented fast path for an embedded widget or any page
that already knows who the provider is.

Set `VITE_PROVIDER_FROM_SERVER=1` to drop the override and watch the SDK resolve from the server
instead. Today that yields the generic label, because nothing is published — which is the honest
render, not a bug. `/login` prints `useProvider().source` (`override` | `server` | `fallback`) so it
is never ambiguous which path is live.

To brand it as your own deployment, swap the five display fields in `demoProvider` and replace
`public/provider-icon.svg`. Nothing else in the app changes.

### `methods` is a contract, not a hint

The UI renders **only what the deployment declares it supports**. A "Sign in with X" button for a
method the server cannot complete is a dead button and a support ticket. `SignInWithProvider`
returns `null` when none of its `requireMethod` values (default `['oidc', 'fedcm']`) is in `methods`.

The one subtlety: **absent `methods` means UNKNOWN, not "nothing"** — the gate *opens*, because a
failed fetch must never lock everyone out of the app. `/login` §3 has a live toggle for this.

### FedCM, stated honestly

FedCM is a browser API, not a redirect: the **browser** draws the account chooser, the page never
sees the account list, and the identity provider serves a `/.well-known/web-identity` document plus
a config endpoint. It is **one tap on first contact** — the user still taps; there is no version of
this that signs someone in without an explicit choice. It is **Chromium-only today** (Chrome/Edge
108+); Firefox and Safari expose no `navigator.credentials.get({ identity })`, so a real integration
keeps the popup/redirect OIDC flow as the fallback — not as a degraded mode, as the path most users
take. And it is **not silent cross-site SSO**: it replaces one mechanism for *user-initiated*
federated sign-in as third-party cookies go away, and carries no session between unrelated sites on
its own.

### SDK component styles are a COPY

`src/styles/vauth-components.css` is a verbatim mirror of
`@rw3iss/auth-client/src/styles/components.css`, kept locally so `index.html` can `<link>` it
directly. **Re-sync it whenever the SDK ships new components:**

```sh
cp node_modules/@rw3iss/auth-client/src/styles/components.css src/styles/vauth-components.css
```

Skipping that step is how the provider components first landed unstyled — the class names existed,
the rules did not.

## Build

```sh
npm run build       # tsc --noEmit then vite build
npm run preview
```

Output lands in `dist/`. Each demo page is lazy-loaded (Vite chunk-splits per dynamic import); the index page is the only thing loaded on first visit.

## Production deploy

Live at **https://auth-demo.rw3iss.com** — pointed at the production auth-server at `https://auth.rw3iss.com/api/v1`.

**Hosting:** static `dist/` files served by nginx from `/var/www/auth-demo.rw3iss.com/dist`, fronted by
Cloudflare. TLS via Let's Encrypt (auto-renew via `certbot-renew.timer`). Nginx config:
`/etc/nginx/conf.d/auth-demo.rw3iss.com.conf`.

> **This repo is public.** The deploy host, SSH user and key are deliberately **not** recorded here —
> they live in the repo's Actions secrets (and in the platform's local-only notes). Don't paste them
> back in.

**Deploy flow** (`.github/workflows/deploy-production.yml`):

1. Merge work into `main`.
2. Fast-forward `production` to the commit you want live and push it:
   ```sh
   git checkout production && git merge --ff-only main && git push origin production
   ```
3. GitHub Actions runs the gates and deploys — also runnable via `workflow_dispatch`:
   - **build-test** — `npm ci --ignore-scripts`, `npm run typecheck`, `npm run build`
     (`VITE_AUTH_SERVER_URL` / `VITE_AUTH_APP_CODE` come from secrets, each with a live default so an
     unset secret can't ship a localhost URL). Uploads `dist/` as an artifact.
   - **deploy** — rsync `dist/` → `/var/www/auth-demo.rw3iss.com/dist/` over SSH, then a smoke curl
     that asserts HTTP 200 and finds `<div id="app">` in the response.

A push to `production` that fails typecheck or build is rejected by the workflow and never reaches the
server. **A push to `main` deploys nothing** — `production` is the deploy branch.

### CI status — verified 2026-08-25

**The workflow has never run, and cannot yet.** Checked against the GitHub API:

- the repo has **zero Actions secrets** (`actions/secrets` → `total_count: 0`), so `DEPLOY_SSH_KEY`,
  `DEPLOY_HOST`, `DEPLOY_USER` and `GH_PAT` are all missing;
- there is **no `production` branch** on the remote — `main` is the only one;
- consequently there are **no workflow runs** in the repo's history.

The bundle currently live was uploaded **by hand** (`last-modified` 2026-07-24), which is also why it
predates anything in this README. To turn CI on: add the four secrets below, then create and push
`production`.

**Required GitHub secrets** (`rw3iss/auth-client-demo` → Settings → Secrets and variables → Actions):

| Secret | Purpose | Required? |
|---|---|---|
| `DEPLOY_SSH_KEY` | Private key for the deploy user on the web host | yes |
| `DEPLOY_HOST` | Web host address | yes |
| `DEPLOY_USER` | SSH user that owns `/var/www/auth-demo.rw3iss.com` | yes |
| `GH_PAT` | PAT with `repo` scope on `rw3iss/*` — CI rewrites git URLs with it so `npm ci` can fetch the `github:rw3iss/auth-client` + `auth-shared` deps | yes |
| `VITE_AUTH_SERVER_URL` | Auth-server origin | no — falls back to `https://auth.rw3iss.com` |
| `VITE_AUTH_APP_CODE` | App code | no — falls back to `auth-client-demo` |

**Manual deploy** (emergency, or until the secrets exist):

```sh
VITE_AUTH_SERVER_URL=https://auth.rw3iss.com \
VITE_AUTH_APP_CODE=auth-client-demo \
  npm run build
rsync -avz --delete -e ssh dist/ "$DEPLOY_USER@$DEPLOY_HOST:/var/www/auth-demo.rw3iss.com/dist/"
```

Note the trailing `dist/` on the remote path — nginx's `root` is
`/var/www/auth-demo.rw3iss.com/dist`, so syncing one level up serves nothing.

## Pre-push hook

The repo ships a pre-push hook at `scripts/git-hooks/pre-push` that runs `npm run typecheck` + `npm run build` before any push. It's installed automatically by `npm install` (via the `prepare` script), or manually with `make install-hooks`. Skip with `SKIP_PREPUSH=1 git push` if you really need to, or `git push --no-verify`.

The hook is a no-op for doc-only pushes (no `*.ts`, `*.tsx`, `*.json`, etc. in the diff).

## Layout

```
public/
└── provider-icon.svg              Placeholder mark for the demo's provider identity
src/
├── main.tsx                       Mount Preact root
├── app.tsx                        Router (preact-iso) + lazy imports
├── auth-client-config.ts          The shared AuthClient  +  demoProvider / providerOverride
├── catalog.ts                     Static feature catalog — single source of truth
├── infra/                         Demo-site chrome (NOT the SDK)
│   ├── AppShell.tsx               Outermost wrapper: <AuthProvider> + <ProviderIdentityProvider>
│   ├── AuthShell.tsx              Centred card chrome for /login, /register, …
│   ├── Header.tsx                 Sticky header with status + brand
│   ├── Breadcrumb.tsx
│   ├── DemoPanel.tsx              Per-feature page frame
│   ├── CodeSnippet.tsx            Collapsible code block w/ highlighter
│   └── CopyButton.tsx             Universal copy-to-clipboard
├── pages/
│   ├── IndexPage.tsx              The 3-column catalog index
│   ├── LoginPage.tsx              Working sign-in card + the provider-component lab
│   ├── NotFoundPage.tsx
│   ├── atoms/                     One file per atom — e.g. LoginButtonPage.tsx
│   ├── forms/                     One file per form
│   └── flows/                     One file per flow
└── styles/
    ├── tokens.css                 Design tokens (theme via CSS vars)
    ├── vauth-components.css       SDK component styles — a COPY; re-sync from the SDK
    └── demo-app.css               Demo-site chrome
```

## Catalog reference

Every demo page derives from a single `CatalogEntry` in `src/catalog.ts`. To add a new feature:

1. Add a `CatalogEntry` (with `id`, `tier`, `componentName`, `summary`, `description`).
2. Drop a matching page file under `pages/${tier}/${PascalCase(id)}Page.tsx`, whose default export is a `createDemoPage({ tier, id, code, render })` call.

That's it — **there is no third step**. `src/app.tsx` enumerates the page files with `import.meta.glob` and walks `CATALOG` to build the route table, so the route, the lazy chunk, the index-page entry and the breadcrumb all follow from those two edits. A catalog entry with no page file is skipped with a console warning rather than crashing the app.

The index page reads from the same config, so the catalog can never silently drift from the available pages.

### The three tiers

| Tier | Purpose | Where it lives in the SDK |
|---|---|---|
| **Atoms** | Single-purpose primitives. Compose them when you need full layout control. | `@rw3iss/auth-client/preact/ui/atoms` |
| **Forms** | Multi-field, single-purpose views. Wire `onSuccess` / `onError` to navigate or toast. | `@rw3iss/auth-client/preact/ui/forms` |
| **Flows** | Full-screen, multi-step compositions. Drop straight into a route. | `@rw3iss/auth-client/preact/ui/flows` |

Or import everything from the top-level barrel: `@rw3iss/auth-client/preact/ui`.

### Feature index

#### Atoms (16)

| Id | Component | What it does |
|---|---|---|
| `auth-status-badge` | `AuthStatusBadge` | Pill showing the current auth status. |
| `user-avatar` | `UserAvatar` | Initials avatar with deterministic color. |
| `user-menu` | `UserMenu` | Header dropdown with identity + sign-out. |
| `logout-button` | `LogoutButton` | One-click sign-out for the current session. |
| `logout-all-button` | `LogoutAllButton` | Terminate every session everywhere. |
| `sso-button` | `SsoButton` (+ Google / Apple / Microsoft / GitHub variants) | Branded "Continue with X" buttons. |
| `sso-button-group` | `SsoButtonGroup` | Pre-arranged stack of all four SSO buttons. |
| — | `SignInWithProvider` | "Sign in with &lt;this deployment&gt;" — the OIDC/FedCM entry point. Demoed on [`/login`](#provider-identity), not in the catalog. |
| — | `ProviderIcon` | The provider's icon, degrading to a monogram. Demoed on `/login`. |
| — | `ProviderBranding` | Icon + name header for the auth forms. Demoed on `/login`. |
| `protected-route` | `ProtectedRoute` | Render children only when authenticated. |
| `guest-only` | `GuestOnly` | Render children only when anonymous. |
| `role-gate` | `RoleGate` | Render children based on token roles. |
| `permission-gate` | `PermissionGate` | Render children based on token permissions. |
| `auth-loading` | `AuthLoading` | Show a spinner during AuthClient bootstrap. |
| `token-expiry-countdown` | `TokenExpiryCountdown` | Live countdown to access-token expiry. |

#### Forms (20)

| Id | Component | What it does |
|---|---|---|
| `login-form` | `LoginForm` | Email + password with built-in 2FA path. |
| `register-form` | `RegisterForm` | Account creation with email + name. |
| `password-reset-request-form` | `PasswordResetRequestForm` | "Forgot your password?" email request. |
| `password-reset-form` | `PasswordResetForm` | Set a new password using a reset token. |
| `change-password-form` | `ChangePasswordForm` | Rotate password (authenticated). |
| `email-verification-notice` | `EmailVerificationNotice` | "Check your email" prompt with resend. |
| `two-factor-enrollment` | `TwoFactorEnrollment` | QR + confirm-code 2FA setup wizard. |
| `two-factor-disable-form` | `TwoFactorDisableForm` | Turn off 2FA (password + code required). |
| `sessions-list` | `SessionsList` | Active sessions table with terminate. |
| `user-profile-card` | `UserProfileCard` | Identity card with org + roles. |
| `org-switcher` | `OrgSwitcher` | Dropdown to switch organization context. |
| `user-lookup-table` | `UserLookupTable` | Admin: bulk-resolve users by email or id. |
| `members-list` | `MembersList` | Org members table with remove action. |
| `invite-member-form` | `InviteMemberForm` | Invite a teammate by email. |
| `invitations-admin-list` | `InvitationsAdminList` | Pending invitations the org has sent out. |
| `invitations-list` | `InvitationsList` | Invitations addressed to the current user. |
| `invitation-accept-card` | `InvitationAcceptCard` | Single-invitation focused accept/decline. |
| `org-role-editor` | `OrgRoleEditor` | Create/edit/delete custom org roles. |
| `org-settings-form` | `OrgSettingsForm` | Edit organization name and slug. |
| `org-create-form` | `OrgCreateForm` | Admin: create a new organization. |

#### Flows (9)

The last two are **demo-authored compositions over the SDK's action hooks**, not components exported by
`@rw3iss/auth-client` — they exist to show the calls, their arguments and every state each can land in,
including the states that look like bugs and are not.

| Id | Component | What it does |
|---|---|---|
| `complete-login-flow` | `CompleteLoginFlow` | Full /login page (SSO + form + 2FA). |
| `complete-signup-flow` | `CompleteSignupFlow` | Full /register page → verify notice. |
| `complete-password-reset-flow` | `CompletePasswordResetFlow` | Branches on token presence — request or complete. |
| `complete-account-security-flow` | `CompleteAccountSecurityFlow` | Full /settings/security page. |
| `complete-sso-callback-flow` | `CompleteSsoCallbackFlow` | Handle the OAuth redirect on /auth/callback. |
| `complete-impersonation-flow` | `CompleteImpersonationFlow` | Admin: impersonate another user with audit. |
| `complete-org-admin-flow` | `CompleteOrgAdminFlow` | Full /settings/organization page. |
| `password-reset-round-trip` | `PasswordResetRoundTrip` † | Both reset calls, every state, and the anti-enumeration contract. |
| `invitation-inbox` | `InvitationInbox` † | Invitee side: list / accept / decline — and why the emailed link is not redeemed. |

† demo-authored composition (see `src/components/`), not an SDK export.

## Theming

Every component reads from CSS variables. Override at any scope to retheme — no JS config. See `src/styles/tokens.css` for the canonical list:

```css
:root {
  --vauth-color-primary: #5b8def;
  --vauth-color-success: #2ec27e;
  --vauth-color-danger:  #e5484d;
  --vauth-radius:        8px;
  /* …and so on. */
}
```

A `[data-theme="light"]` block in tokens.css shows the inverted palette — drop that attribute on any wrapper for a light surface.

## Other frameworks

Today: Preact only. The same component patterns will land in `@rw3iss/auth-client/{react,solid,vue}/ui` next; the framework adapters are already in place, just the UI components remain to be ported. The intent is identical APIs across all four — pick the one that matches your runtime.

## Notes / caveats

- Most components call the real auth-server. Without a running server you'll see network errors in the action hooks — the demo renders the UI shell anyway so you can inspect the form.
- **`npm run dev` against a DEPLOYED auth-server fails on CORS, and the symptom is misleading.** Neither
  `auth.rw3iss.com` nor `auth.civicgate.org` allow-lists `http://localhost:3010`; the preflight returns
  204 with no `Access-Control-Allow-Origin`, so every action reports `Failed to fetch` — which reads as
  "the server is down" when the server is fine and answering. Only the deployed demo origin
  (`https://auth-demo.rw3iss.com`) is on the list. For local work, run an auth-server locally
  (`VITE_AUTH_SERVER_URL=http://localhost:8080`, the default) or add your dev origin to the target
  deployment's CORS configuration. Check it in one line:
  ```sh
  curl -si -X OPTIONS "$AUTH/api/v1/auth/password/reset-request" \
    -H 'Origin: http://localhost:3010' -H 'Access-Control-Request-Method: POST' | grep -i allow-origin
  ```
- The org-switcher demo approximates org-context switching; first-class `refreshAccessToken({ organizationId })` is on the roadmap.
- SSO buttons navigate the browser to the provider. In the demo they redirect back to the SSO-callback-flow demo page so you can walk the whole flow end-to-end.
- **`SsoButton*` and `SignInWithProvider` answer different questions.** `SsoButton` is "continue with
  Google / Apple / Microsoft / GitHub" — a THIRD party, of which there are several.
  `SignInWithProvider` is "sign in with *this* auth-server", of which there is exactly one per
  installation. Both can appear on the same page; neither replaces the other.
- **`/login`'s federated buttons are inert.** This deployment publishes no OIDC endpoints yet
  (`/.well-known/openid-configuration` → 404), so the demo stops at the point of redirect and says so
  rather than sending you to a dead URL.
- **A same-origin icon that 404s can beat `ProviderIcon`'s error listener** and leave the browser's
  broken-image glyph on screen instead of the monogram. The `/login` demo therefore uses an
  unresolvable host (`*.invalid`) so the failure is unambiguously asynchronous.
