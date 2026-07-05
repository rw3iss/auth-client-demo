# @vendidit/auth-client-demo

📚 **Full documentation**: [docs.auth.vendidit.com](https://docs.auth.vendidit.com/playground/overview/)

Live demo + feature catalog for [`@vendidit/auth-client`](https://github.com/Vendidit/auth-client) and its Preact UI components. Renders every atom, form, and end-to-end flow shipped by the SDK with a copy-paste code snippet next to each one.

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

## Quickstart

```sh
npm install
npm run dev
```

Opens at `http://localhost:3010`.

Point the demo at an auth-server via env (defaults to `http://localhost:8080/api/v1`):

```sh
# .env.local
VITE_AUTH_SERVER_URL=https://auth.dev.vendidit.com
VITE_AUTH_APP_CODE=auth-client-demo
```

The demo gracefully shows error states when the API is unreachable — every component renders its UI shell so you can inspect it offline.

## Build

```sh
npm run build       # tsc --noEmit then vite build
npm run preview
```

Output lands in `dist/`. Each demo page is lazy-loaded (Vite chunk-splits per dynamic import); the index page is the only thing loaded on first visit.

## Production deploy

Live at **https://auth-demo.vendidit.com** — pointed at the production auth-server at `https://new-auth.vendidit.com/api/v1`.

**Hosting:** static `dist/` files served by nginx on the `ven-misc` EC2 box (18.217.9.116). Files live at `/var/www/auth-demo.vendidit.com/`. TLS via Let's Encrypt (auto-renew via `certbot-renew.timer`). Nginx config: `/etc/nginx/conf.d/auth-demo.vendidit.com.conf`.

**Deploy flow:**

1. Merge work into `main`.
2. Fast-forward `production` to the commit you want live and push it:
   ```sh
   git checkout production && git merge --ff-only main && \
     git -c http.extraheader="Authorization: bearer $GH_TOKEN_WORK" \
       push https://github.com/Vendidit/auth-client-demo.git production
   ```
3. GitHub Actions (`.github/workflows/deploy-production.yml`) runs the gates and deploys:
   - **build-test** — `npm ci`, `npm run typecheck`, `npm run build` (with `VITE_AUTH_SERVER_URL` + `VITE_AUTH_APP_CODE` from repo secrets).
   - **deploy** — rsync the built `dist/` to `/var/www/auth-demo.vendidit.com/` via SSH, then a smoke curl against the live URL.

A push to `production` that fails typecheck or build is rejected by the workflow and never reaches the server.

**Manual deploy** (emergency, or while GH Actions is unavailable):

```sh
VITE_AUTH_SERVER_URL=https://new-auth.vendidit.com \
VITE_AUTH_APP_CODE=auth-client-demo \
  npm run build
rsync -avz --delete \
  -e "ssh -i ~/Sites/ven/_keys/dev-admins.pem" \
  dist/ ec2-user@18.217.9.116:/var/www/auth-demo.vendidit.com/
```

**Required GitHub secrets** (`Vendidit/auth-client-demo` → Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `DEPLOY_SSH_KEY` | Contents of `~/Sites/ven/_keys/dev-admins.pem` |
| `DEPLOY_HOST` | `18.217.9.116` |
| `DEPLOY_USER` | `ec2-user` |
| `VITE_AUTH_SERVER_URL` | `https://new-auth.vendidit.com/api/v1` |
| `VITE_AUTH_APP_CODE` | `auth-client-demo` |
| `VENDIDIT_BOT_TOKEN` | PAT with `repo` scope on `Vendidit/*` (CI uses it to clone the sibling `@vendidit/auth-client` SDK at build time) |

## Pre-push hook

The repo ships a pre-push hook at `scripts/git-hooks/pre-push` that runs `npm run typecheck` + `npm run build` before any push. It's installed automatically by `npm install` (via the `prepare` script), or manually with `make install-hooks`. Skip with `SKIP_PREPUSH=1 git push` if you really need to, or `git push --no-verify`.

The hook is a no-op for doc-only pushes (no `*.ts`, `*.tsx`, `*.json`, etc. in the diff).

## Layout

```
src/
├── main.tsx                       Mount Preact root
├── app.tsx                        Router (preact-iso) + lazy imports
├── auth-client-config.ts          The shared AuthClient instance
├── catalog.ts                     Static feature catalog — single source of truth
├── infra/                         Demo-site chrome (NOT the SDK)
│   ├── AppShell.tsx               Outermost wrapper + <AuthProvider>
│   ├── Header.tsx                 Sticky header with status + brand
│   ├── Breadcrumb.tsx
│   ├── DemoPanel.tsx              Per-feature page frame
│   ├── CodeSnippet.tsx            Collapsible code block w/ highlighter
│   └── CopyButton.tsx             Universal copy-to-clipboard
├── pages/
│   ├── IndexPage.tsx              The 3-column catalog index
│   ├── NotFoundPage.tsx
│   ├── atoms/                     One file per atom — e.g. LoginButtonPage.tsx
│   ├── forms/                     One file per form
│   └── flows/                     One file per flow
└── styles/
    ├── tokens.css                 Design tokens (theme via CSS vars)
    ├── vauth-components.css       SDK component styles (themed via vars)
    └── demo-app.css               Demo-site chrome
```

## Catalog reference

Every demo page derives from a single `CatalogEntry` in `src/catalog.ts`. To add a new feature:

1. Add a `CatalogEntry` (with `id`, `tier`, `componentName`, `summary`, `description`).
2. Drop a matching page file under `pages/${tier}/${PascalCase(id)}Page.tsx`.
3. Wire the lazy import + route in `src/app.tsx`.

The index page reads from the same config, so the catalog can never silently drift from the available pages.

### The three tiers

| Tier | Purpose | Where it lives in the SDK |
|---|---|---|
| **Atoms** | Single-purpose primitives. Compose them when you need full layout control. | `@vendidit/auth-client/preact/ui/atoms` |
| **Forms** | Multi-field, single-purpose views. Wire `onSuccess` / `onError` to navigate or toast. | `@vendidit/auth-client/preact/ui/forms` |
| **Flows** | Full-screen, multi-step compositions. Drop straight into a route. | `@vendidit/auth-client/preact/ui/flows` |

Or import everything from the top-level barrel: `@vendidit/auth-client/preact/ui`.

### Feature index

#### Atoms (13)

| Id | Component | What it does |
|---|---|---|
| `auth-status-badge` | `AuthStatusBadge` | Pill showing the current auth status. |
| `user-avatar` | `UserAvatar` | Initials avatar with deterministic color. |
| `user-menu` | `UserMenu` | Header dropdown with identity + sign-out. |
| `logout-button` | `LogoutButton` | One-click sign-out for the current session. |
| `logout-all-button` | `LogoutAllButton` | Terminate every session everywhere. |
| `sso-button` | `SsoButton` (+ Google / Apple / Microsoft / GitHub variants) | Branded "Continue with X" buttons. |
| `sso-button-group` | `SsoButtonGroup` | Pre-arranged stack of all four SSO buttons. |
| `protected-route` | `ProtectedRoute` | Render children only when authenticated. |
| `guest-only` | `GuestOnly` | Render children only when anonymous. |
| `role-gate` | `RoleGate` | Render children based on token roles. |
| `permission-gate` | `PermissionGate` | Render children based on token permissions. |
| `auth-loading` | `AuthLoading` | Show a spinner during AuthClient bootstrap. |
| `token-expiry-countdown` | `TokenExpiryCountdown` | Live countdown to access-token expiry. |

#### Forms (12)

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

#### Flows (6)

| Id | Component | What it does |
|---|---|---|
| `complete-login-flow` | `CompleteLoginFlow` | Full /login page (SSO + form + 2FA). |
| `complete-signup-flow` | `CompleteSignupFlow` | Full /register page → verify notice. |
| `complete-password-reset-flow` | `CompletePasswordResetFlow` | Branches on token presence — request or complete. |
| `complete-account-security-flow` | `CompleteAccountSecurityFlow` | Full /settings/security page. |
| `complete-sso-callback-flow` | `CompleteSsoCallbackFlow` | Handle the OAuth redirect on /auth/callback. |
| `complete-impersonation-flow` | `CompleteImpersonationFlow` | Admin: impersonate another user with audit. |
| `complete-org-admin-flow` | `CompleteOrgAdminFlow` | Full /settings/organization page. |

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

Today: Preact only. The same component patterns will land in `@vendidit/auth-client/{react,solid,vue}/ui` next; the framework adapters are already in place, just the UI components remain to be ported. The intent is identical APIs across all four — pick the one that matches your runtime.

## Notes / caveats

- Most components call the real auth-server. Without a running server you'll see network errors in the action hooks — the demo renders the UI shell anyway so you can inspect the form.
- The org-switcher demo approximates org-context switching; first-class `refreshAccessToken({ organizationId })` is on the roadmap.
- SSO buttons navigate the browser to the provider. In the demo they redirect back to the SSO-callback-flow demo page so you can walk the whole flow end-to-end.
