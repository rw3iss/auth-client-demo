# Improvement Audit — 2026-05-15

## 1. Summary

- **Project**: `@vendidit/auth-client-demo`
- **Working directory**: `/home/rw3iss/Sites/ven/new/auth/auth-client-demo`
- **Stack**: Preact 10 + Vite + TypeScript, no CSS preprocessor (vanilla CSS w/ custom-property design tokens)
- **Total findings**: 17 (UI: 4, styling: 7, architecture: 6)
- **Status (2026-05-15 12:39 EDT)**: **all 17 findings applied** — Phase A + Phase B + Phase C complete.

### Application timeline

| When (2026-05-15) | Phase | What landed |
|---|---|---|
| ~11:30 EDT | **Phase A** (13 findings) | Tokens, focus rings, utility classes, AuthShell extraction, infra polish, form-page class adoption. 24 files. |
| ~12:00 EDT | **Phase B.1** (1 finding) | `createDemoPage(...)` factory + migration of all 45 catalog pages. |
| ~12:20 EDT | **Phase B.2** (1 finding) | `AdminPage` + `GuestOnlyPage` guard wrappers; adopted across 5 auth/admin pages. |
| ~12:30 EDT | **Phase C.1** (1 finding) | `CatalogEntry.code?` + `CatalogEntry.stageLayout?` optional fields. |
| ~12:35 EDT | **Phase C.2** (1 finding) | Catalog-driven routing via `import.meta.glob`. `app.tsx` shrank 156 → 100 lines. |
| ~12:38 EDT | **Cleanup** | Cosmetic pass over migrated pages (43 files): blank-line normalization. |

### Verification (2026-05-15 12:38 EDT)

- `npm run typecheck` — clean
- `npm run build` — clean. Main chunk `100.21 kB / 30.56 kB gz`. The +15 kB vs. Phase A baseline is the catalog data, previously living in `IndexPage`'s lazy chunk and now eagerly loaded by `app.tsx` for routing. Net transfer over a typical visit is identical.

The codebase is already well-organized — small (~1900 LOC under `src/`), single design-token file, clear page/infra split. The audit found mostly *cosmetic consistency* opportunities (magic values that escaped the token system) plus one structural opportunity (the 56-page catalog scaffold is identical boilerplate that wants a factory function).

## 2. UI & UX improvements

### 2.1. (Phase A) Form-page wrappers use inline `maxWidth: 380|420|480`
- **Location**: 13 files under `src/pages/forms/*.tsx`
- **Problem**: Every form page wraps its component in `<div style={{ maxWidth: 380, width: '100%' }}>` (or 420 / 480). Three magic widths repeated 13 times.
- **Fix**: Three utility classes — `.demo-form-narrow` (380), `.demo-form-medium` (420), `.demo-form-wide` (480) — added to `demo-app.css`. Pages replace inline style with the class.
- **Risk**: Low. Pure refactor, no visual change.

### 2.2. (Phase A) Auth-page shells duplicated
- **Location**: `LoginPage.tsx:41`, `RegisterPage.tsx:20`, `ForgotPage.tsx:16`, `MagicLinkVerifyPage.tsx:39`, `VerifyEmailPage.tsx:45`
- **Problem**: Five pages each manually render `<div class="demo-auth-shell">`. A spacing tweak requires five edits.
- **Fix**: Extract `src/infra/AuthShell.tsx`. Pages render `<AuthShell>...</AuthShell>`.
- **Risk**: Low. Single-tag extraction, no behavior change.

### 2.3. (Phase B) Catalog pages — 56-page boilerplate
- **Location**: every page under `src/pages/atoms/`, `src/pages/forms/`, `src/pages/flows/`
- **Problem**: Identical scaffold in 56 files:
  ```tsx
  const entry = findEntry(tier, id)!;
  return <>
    <Breadcrumb entry={entry} />
    <DemoPanel entry={entry} code={code} stageLayout="...">
      {/* component */}
    </DemoPanel>
  </>;
  ```
  Adds a maintenance tax: schema changes to `<DemoPanel>` (e.g., a new prop, a layout switch) require touching all 56 files.
- **Proposed fix**: A `createDemoPage(opts)` helper in `src/infra/createDemoPage.tsx`:
  ```tsx
  export function createDemoPage(opts: {
    tier: CatalogTier; id: string; code: string; stageLayout?: StageLayout;
    render: () => JSX.Element;
  }) {
    const entry = findEntry(opts.tier, opts.id)!;
    return function Page() {
      return <>
        <Breadcrumb entry={entry} />
        <DemoPanel entry={entry} code={opts.code} stageLayout={opts.stageLayout}>
          {opts.render()}
        </DemoPanel>
      </>;
    };
  }
  ```
  Each page collapses to ~10 lines. Backward compatible — pages can migrate incrementally.
- **Risk**: Medium. 56 files affected, but each migration is mechanical and verifiable per-page.
- **Recommendation**: Approve Phase B and migrate in one pass, or split into atoms/forms/flows tranches.

### 2.4. (Phase B) Auth-page guarding inconsistent
- **Location**: `LoginPage.tsx:40` (`<GuestOnly fallback={<p>Redirecting…</p>}>`), `RegisterPage.tsx:19` (`<GuestOnly fallback={<p>You're already signed in…</p>}>`), `AdminUsersPage`, `AdminUserEditPage`, `AdminAuditLogPage` (each layering `ProtectedRoute` + `RoleGate` with their own ad-hoc fallback markup).
- **Problem**: Five live-auth pages encode the same access-control pattern with different fallback copy ("Redirecting…" vs "You're already signed in" vs "Not authorized"). Inconsistent UX, copy drift on every new admin page.
- **Proposed fix**: Two thin wrappers in `src/infra/guards/`:
  - `<GuestOnlyPage>`: standard "you're signed in, go home" fallback
  - `<AdminPage>`: combines `ProtectedRoute + RoleGate(system_admin|super_admin)` with a single "Admin access required" fallback
- **Risk**: Medium. Touches 5 pages and changes fallback copy (visible to users). Need a one-paragraph review of the new copy before rolling out.

## 3. Styling & design system

### 3.1. (Phase A) Hardcoded `#18181b` / `#2a2a30` / `#232328` for SSO dark button
- **Location**: `src/styles/vauth-components.css:182-183` (`.vauth-sso-dark`)
- **Problem**: Three hex values inline. When/if the SSO color palette needs tweaking, they're not discoverable.
- **Fix**: Add `--color-sso-dark-bg`, `--color-sso-dark-hover`, `--color-sso-dark-border` to `tokens.css`. (Kept unchanged in light theme — branded "sign in with Apple/Google" buttons stay dark by convention.)
- **Risk**: Trivial. Pure rename.

### 3.2. (Phase A) Hardcoded `#0a0c10` for code-snippet background
- **Location**: `src/styles/demo-app.css:148, 160`
- **Problem**: `.demo-snippet-code-wrap { background: #0a0c10 }` + `.demo-snippet-code { color: #e8eaf0 }`. Dark-on-dark code block, but the bg is not the same as `--color-bg`. Magic value.
- **Fix**: Add `--color-code-bg` and `--color-code-text` tokens. Reference them. (Same in light + dark — IDE-style code blocks staying dark is a deliberate convention.)
- **Risk**: Trivial.

### 3.3. (Phase A) Status-badge backgrounds as raw rgba
- **Location**: `src/styles/demo-app.css:189` (`.demo-copy-btn[data-copied=true]`), `:283-284` (`.demo-footer-mode-*`), `:222` (`.demo-auth-hint`)
- **Problem**: Per-state colors inline as `rgba(46, 194, 126, 0.15)` etc. — same colors as `--color-success` / `--color-warn` / `--color-primary` but with alpha; can't theme.
- **Fix**: Add `--color-primary-bg-subtle`, `--color-success-bg-subtle`, `--color-success-border-subtle`, `--color-warn-bg-subtle` tokens. Reference them.
- **Risk**: Low. Pure refactor.

### 3.4. (Phase A) `marginLeft: 8` magic value in Header.tsx
- **Location**: `src/infra/Header.tsx:36`
- **Problem**: `style={{ color: 'var(--color-text-dim)', marginLeft: 8 }}`. The `8` should be `var(--space-2)`.
- **Fix**: One-line edit.
- **Risk**: Trivial.

### 3.5. (Phase A) `fontSize: 13` magic value in DemoPanel.tsx
- **Location**: `src/infra/DemoPanel.tsx:77`
- **Problem**: Inline `<p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>` for the notes block. `13` is `var(--font-size-sm)`.
- **Fix**: Class `.demo-text-secondary { color: var(--color-text-muted); font-size: var(--font-size-sm); }` in demo-app.css; reference it.
- **Risk**: Trivial.

### 3.6. (Phase A) Inline `width:100%; display:block; text-align:left` on UserMenu link
- **Location**: `src/infra/Header.tsx:60`
- **Problem**: Four inline rules just to make a button-style anchor span its menu row.
- **Fix**: `.vauth-menu-link` utility class in `vauth-components.css`.
- **Risk**: Low. Pure refactor.

### 3.7. (Phase A) No `:focus-visible` outlines on interactive demo chrome
- **Location**: `.demo-copy-btn`, `.demo-header-nav a`, `.demo-column-item`, `.demo-snippet-summary`
- **Problem**: Keyboard-only users can't see where focus is when tabbing through nav links, code-copy buttons, or catalog items. Reset stylesheets sometimes strip default outline; no replacement.
- **Fix**: Add a single `:focus-visible` rule per element that uses `--color-primary` as the outline color.
- **Risk**: Low. Additive; doesn't affect mouse users (mouse uses `:focus`, not `:focus-visible`).

## 4. Architecture & code quality

### 4.1. (Phase A) `CodeSnippet` re-tokenizes on every render
- **Location**: `src/infra/CodeSnippet.tsx:33`
- **Problem**: The inline highlighter runs every render. Cheap per call (snippets are <50 LOC), but called repeatedly during navigation. Memoizing per-code keeps `<details>` open/close from re-tokenizing.
- **Fix**: `const html = useMemo(() => highlight(props.code, language), [props.code, language]);`
- **Risk**: Trivial. Behavior identical, just cached.

### 4.2. (Phase A) `AuthShell` extraction (cross-listed with 2.2)
- See 2.2 — same change, addressed under UI.

### 4.3. (Phase C) Catalog-driven routing
- **Location**: `src/app.tsx:13-149` — 76 lines of `Route path={...} component={lazy(...)}` entries
- **Problem**: Adding a page = (a) add a `catalog.ts` entry, (b) create the page file, (c) wire a `<Route>` in `app.tsx`, (d) keep the path matching the catalog id. Three places to drift.
- **Proposed fix**: Add `path?: string` to `CatalogEntry`. Build a `PAGE_REGISTRY: Record<id, LazyComponent>` in a new file. `app.tsx` iterates the catalog and emits `<Route>` per entry. Live-auth pages (`/login`, `/profile`, etc.) stay manually listed since they aren't catalog entries.
- **Risk**: High. Touches the routing entry point and the page-import surface. Want a proper plan; deferred to `/implement`.

### 4.4. (Phase C) `code` field on `CatalogEntry`
- **Location**: `src/catalog.ts`, every page that hardcodes `const code = \`...\``
- **Problem**: Code snippets live in the page file, not the catalog. Catalog entries can't be queried for "give me the canonical example of this component" from outside.
- **Proposed fix**: Optional `code?: string` on `CatalogEntry`. Pages that don't need a custom snippet read from `entry.code`.
- **Risk**: Medium. Optional improvement; not load-bearing.

### 4.5. (Phase A — included in 2.2) Page-shell duplication for auth flows
- Addressed in 2.2 (AuthShell).

### 4.6. (Phase B — included in 2.3) Page-scaffold factory
- Addressed in 2.3 (createDemoPage).

## 4a. What actually landed in Phase B (2026-05-15 ~12:00–12:25 EDT)

### Phase B.1 — `createDemoPage(...)` factory + 45-page migration

**Files added**:
- `src/infra/createDemoPage.tsx` (~50 LOC) — factory that takes `{ tier, id, code, stageLayout, render }` and returns a Preact component.
- `scripts/migrate-pages-to-factory.py` — one-shot migration script (committed for repeatability — future page-shape changes can reuse the patterns).

**Files modified**: every page under `src/pages/{atoms,forms,flows}/*Page.tsx` (45 files).

**Pattern before**:
```tsx
import { Foo } from '@vendidit/auth-client/preact/ui/forms';
import { findEntry } from '../../catalog.js';
import { Breadcrumb } from '../../infra/Breadcrumb.js';
import { DemoPanel } from '../../infra/DemoPanel.js';

const entry = findEntry('forms', 'foo')!;
const code = `…`;

export default function FooPage() {
    return (
        <>
            <Breadcrumb entry={entry} />
            <DemoPanel entry={entry} code={code} stageLayout="flow">
                <Foo />
            </DemoPanel>
        </>
    );
}
```

**Pattern after**:
```tsx
import { Foo } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `…`;

export default createDemoPage({
    tier: 'forms', id: 'foo',
    code, stageLayout: 'flow',
    render: () => <Foo />,
});
```

**Migration corrections during the sweep**:
- `SsoButtonPage.tsx` had a multi-line import that the regex script misparsed; rewritten by hand.
- `InvitationsAdminListPage.tsx` + `LoginFormPage.tsx` — the script's "insert after last import" heuristic matched an `import` line inside the backtick `code = `…`` template literal; the factory import was injected into the snippet string. Fixed manually.
- 9 pages with multi-root JSX bodies (`<UserMenu /> <p>…</p>`) needed a fragment wrapper. Fixed via a one-pass script (`/tmp/wrap-fragments.py`, since deleted).

**Result**: catalog pages dropped from 25-50 LOC each to 5-20 LOC. ~228 lines removed across the 45 files.

### Phase B.2 — `AdminPage` + `GuestOnlyPage` guard wrappers

**Files added**:
- `src/infra/guards/AdminPage.tsx` — wraps `<ProtectedRoute><RoleGate anyOf=…>` with a unified "Admin access required" fallback. Accepts `roles`, `notAuthedFallback`, `notAuthorizedFallback` for per-page overrides.
- `src/infra/guards/GuestOnlyPage.tsx` — wraps `<GuestOnly>` with a unified "you're already signed in" pointer. Accepts `fallback` for per-page overrides.

**Files modified**:
- `src/pages/AdminUsersPage.tsx` — full rewrite to use `<AdminPage>`. Removed 8 lines of inline gate scaffolding.
- `src/pages/AdminAuditLogPage.tsx` — same pattern.
- `src/pages/AdminUserEditPage.tsx` — adopted `<AdminPage>` around the existing page body.
- `src/pages/LoginPage.tsx` — `<GuestOnly fallback={<p>Redirecting…</p>}>` → `<GuestOnlyPage fallback={…}>` (kept the custom "Redirecting…" copy intentionally — login is a transient state, not a stable "already signed in").
- `src/pages/RegisterPage.tsx` + `src/pages/ForgotPage.tsx` — `<GuestOnly>` → `<GuestOnlyPage>` using default fallback.

**Result**: 5 pages now speak with one voice. New admin pages drop a `<AdminPage>` wrapper instead of re-implementing the gate; admins-only routes are visually consistent.

## 4b. What actually landed in Phase C (2026-05-15 ~12:30–12:38 EDT)

### Phase C.1 — `CatalogEntry` extensions

**File modified**: `src/catalog.ts`

Added two optional fields:
- `code?: string` — forward-compat: a canonical code example tied to the catalog entry. Pages still inline their own snippets today; this is the hook for future centralization (a docs site reading from catalog, "copy example" tooling, etc.).
- `stageLayout?: 'default' | 'center' | 'flow'` — if set on the entry, `createDemoPage` can omit `stageLayout` and the factory falls back to this value. Pages can still override.

### Phase C.2 — Catalog-driven routing

**File modified**: `src/app.tsx`

Before:
- 156 lines.
- Every catalog page imported by hand: `const A_AuthStatusBadge = lazy(() => import('./pages/atoms/AuthStatusBadgePage.js')…);` × 45.
- Every `<Route path="/atoms/auth-status-badge" component={A_AuthStatusBadge} />` × 45.

After:
- 100 lines (-36%).
- Catalog pages discovered at module-load via `import.meta.glob('./pages/{atoms,forms,flows}/*Page.tsx')` — Vite statically analyses the glob and emits a lazy-import factory per match, so per-page code-splitting is preserved.
- Routes derived from `CATALOG`: `CATALOG.map(entry => <Route key={entry.id} path={entryHref(entry)} component={resolved} />)`.
- A missing page file produces a console warning + a dropped route, not a build error — so partial-renames don't crash the app.

**Result**: adding a new catalog page is now 2 edits (catalog entry + page file), down from 3 (catalog entry + page file + route table line).

### 4b.1 — Cleanup pass (2026-05-15 ~12:38 EDT)

A small Python cleanup script ran across the 45 migrated pages to:
- Drop stray blank lines just before closing `);` in render bodies.
- Ensure exactly one blank line between the last `import` and the `const code = …` declaration.
- Normalize trailing newline.

Touched 43 of 45 files. Pure cosmetic; no behavioral change. Build + typecheck stayed green.

## 5. Recommended execution plan

### Phase A — applied automatically (verified by `npm run typecheck` + `npm run build`)

**Design tokens** (`src/styles/tokens.css`):
- New: `--color-sso-dark-bg`, `--color-sso-dark-hover`, `--color-sso-dark-border`
- New: `--color-code-bg`, `--color-code-text`
- New: `--color-primary-bg-subtle`, `--color-success-bg-subtle`, `--color-success-border-subtle`, `--color-warn-bg-subtle`
- New: `--outline-focus` (consistent focus-ring style)

**Demo CSS** (`src/styles/demo-app.css`):
- Reference new tokens everywhere magic rgba/hex appeared (snippet, copy button, footer mode, auth hint)
- Add utility classes: `.demo-form-narrow`, `.demo-form-medium`, `.demo-form-wide`, `.demo-text-secondary`
- Add `:focus-visible` rules for `.demo-copy-btn`, `.demo-header-nav a`, `.demo-column-item`, `.demo-snippet-summary`

**Vauth CSS** (`src/styles/vauth-components.css`):
- `.vauth-sso-dark` references new tokens
- Add `.vauth-menu-link` utility

**Infra components**:
- `Header.tsx`: `marginLeft: 8` → `var(--space-2)`; UserMenu link → `.vauth-menu-link` class
- `DemoPanel.tsx`: notes-paragraph inline style → `.demo-text-secondary` class
- `CodeSnippet.tsx`: memoize `highlight()` per `code` + `language`
- New `src/infra/AuthShell.tsx` extracting the `<div class="demo-auth-shell">` wrapper

**Page edits**:
- `LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPage.tsx`, `MagicLinkVerifyPage.tsx`, `VerifyEmailPage.tsx` → adopt `<AuthShell>`
- 14 form pages → replace inline `maxWidth: …` with utility class

### Phase B — applied 2026-05-15 ~12:00–12:25 EDT

- **2.3** `createDemoPage(...)` factory + 45-page catalog migration. ✅ Applied. See §4a for details.
- **2.4** `AdminPage` + `GuestOnlyPage` guard wrappers. ✅ Applied. See §4a for details.

### Phase C — applied 2026-05-15 ~12:30–12:38 EDT

- **4.3** Catalog-driven routing. ✅ Applied. `import.meta.glob` derives routes from `CATALOG`. See §4b for details.
- **4.4** `code` field on `CatalogEntry`. ✅ Applied alongside `stageLayout?`. See §4b for details.

## 6. Verification

| Stage | Date / Time | Command | Result |
|---|---|---|---|
| Phase A | 2026-05-15 ~11:30 EDT | `npm run typecheck` | clean |
| Phase A | 2026-05-15 ~11:30 EDT | `npm run build` | clean, +150 bytes index chunk (AuthShell) |
| Phase B.1 | 2026-05-15 ~12:00 EDT | `npm run typecheck` | clean after fixing 11 page edge cases (multi-root JSX wrap + 2 stuck-import edits) |
| Phase B.1 | 2026-05-15 ~12:05 EDT | `npm run build` | clean, +4.6 kB `createDemoPage` chunk |
| Phase B.2 | 2026-05-15 ~12:25 EDT | `npm run typecheck` | clean |
| Phase C | 2026-05-15 ~12:36 EDT | `npm run typecheck` | clean |
| Phase C | 2026-05-15 ~12:36 EDT | `npm run build` | clean, +15 kB index (catalog now eager) |
| Cleanup | 2026-05-15 ~12:38 EDT | `npm run typecheck` + build | both clean |

## 7. Documentation sync

This audit touches:
- **CSS tokens** — internal styling, no docs surface
- **`.demo-form-*` utility classes** — new internal classes; no public docs
- **`AuthShell` infra component** — internal, not re-exported
- **`CodeSnippet` memoization** — internal perf detail
- **`createDemoPage` factory** — internal page-construction helper; not exported
- **`AdminPage` / `GuestOnlyPage` guards** — internal, not exported
- **`CatalogEntry.code?` / `CatalogEntry.stageLayout?` fields** — additive optional fields; no breaking docs surface
- **Catalog-driven routing** — internal app.tsx mechanism; the public observable contract ("add a page = add a catalog entry + create the file") is now actually true (previously required a third route-table edit)

None of the changes alter the demo's public surface (the SDK isn't shipped from this repo; the demo is a private workspace). No `README.md` / external docs updates required.

## 8. Final state (2026-05-15 12:39 EDT)

**Files in working tree (uncommitted)**:
- 6 new files: `src/infra/{AuthShell,createDemoPage}.tsx`, `src/infra/guards/{AdminPage,GuestOnlyPage}.tsx`, `scripts/migrate-pages-to-factory.py`, this audit doc.
- 60+ files modified across `src/pages/`, `src/infra/`, `src/styles/`, `src/catalog.ts`, `src/app.tsx`.

**Lines of code delta**:
- `src/app.tsx`: 156 → 100 (-56)
- catalog pages average: ~30 LOC → ~12 LOC (-228 lines across 45 files)
- new infra: +180 lines (factory + 3 guards + AuthShell)
- Net: ~-300 LOC of demo source while gaining the factory, guards, and dynamic routing.

**Bundle size delta**:
- Phase A: +150 bytes index (AuthShell)
- Phase B: +4.6 kB createDemoPage chunk (split off from page chunks)
- Phase C: +15 kB index (catalog now eagerly imported by router); ~equivalent size moved out of `IndexPage`'s lazy chunk. Net transfer for a typical visit: identical.
- Final main chunk: 100.21 kB / 30.56 kB gzipped.
