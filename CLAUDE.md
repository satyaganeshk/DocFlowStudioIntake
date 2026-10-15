# CLAUDE.md

Guidance for Claude Code working in this repository. **Read [`README.md`](./README.md) first** — it covers the high-level purpose, available scripts, and project structure.

This file only contains things that are _specific to Claude_ and not already in the README.

## What this repo is

**DocFlow Studio** is a portfolio demo of a document-template authoring tool. It is a fork of a
real internal intake tool, with every real backend call, real auth provider, and real branding
replaced by a self-contained mock layer — see the "Demo architecture" section below. There is no
backend to run, no environment to configure, and no secrets anywhere in this repo.

Stack at a glance:

- React 18 + Vite + TypeScript
- **MUI v7** + Tailwind CSS v4 for styling
- **Zustand** for global state ([`src/store/useStore.ts`](./src/store/useStore.ts))
- **Local credential auth** (no real identity provider) — see [`src/components/auth/AuthProvider.tsx`](./src/components/auth/AuthProvider.tsx)
- **Mock data backend** — see [`src/mockData/`](./src/mockData/)
- **Monaco** (`@monaco-editor/react`) for JSON editing
- **react-pdf-viewer** for PDF preview
- Roles: Admin, Developer, Compliance Trainer, Transaction Trainer, Production Support, Manager (see [`src/constants/permissions.ts`](./src/constants/permissions.ts))

## Where things live

| Path | Purpose |
|---|---|
| [`src/App.tsx`](./src/App.tsx) / [`src/main.tsx`](./src/main.tsx) | Router bootstrap. |
| [`src/components/auth/`](./src/components/auth/) | Local login, route guards. |
| [`src/components/layout/`](./src/components/layout/) | Shell components (nav, header, sidebar). |
| [`src/components/login/`](./src/components/login/) | Login screen — lists the demo accounts. |
| [`src/components/tool/`](./src/components/tool/) | Page-level components — Documents list, Page editor, Publish/Sync dashboard, Escalations, Prompt management, etc. |
| [`src/components/page-editor/`](./src/components/page-editor/) | Sub-components used inside the page editor. |
| [`src/components/test-editor/`](./src/components/test-editor/) | Sub-components for the test-validation flow. |
| [`src/components/common/`](./src/components/common/) | Cross-page shared components. |
| [`src/components/ui/`](./src/components/ui/) | Low-level UI primitives. |
| [`src/functions/`](./src/functions/) | One file per "API call". Each wraps a call into `src/mockData/mockDb.ts`. Name = action (e.g. `getAllDocumentVersions.ts`, `getAllStates.ts`). |
| [`src/mockData/`](./src/mockData/) | The entire mock backend — `seedData.ts` (dataset generators), `mockDb.ts` (the in-memory/`localStorage`-backed singleton every function file calls), `utils.ts`, `assets.ts`. |
| [`src/models/`](./src/models/) | TypeScript interfaces describing the data shapes. |
| [`src/store/useStore.ts`](./src/store/useStore.ts) | Zustand global store. |
| [`src/hooks/usePermissions.ts`](./src/hooks/usePermissions.ts) | Role/permission hook — consult this before gating UI. |
| [`src/constants/permissions.ts`](./src/constants/permissions.ts) | Role → permission mapping. |
| [`src/constants/appConstants.ts`](./src/constants/appConstants.ts) | Static constants (route paths, status strings, etc.). |
| [`src/utils/permissionHelper.ts`](./src/utils/permissionHelper.ts), [`src/utils/roleHelpers.ts`](./src/utils/roleHelpers.ts), [`src/utils/roleUtils.ts`](./src/utils/roleUtils.ts) | Role/permission utilities, including role extraction/normalization. Pick the existing helper before adding a new one. |
| [`src/utils/localStorageHelper.ts`](./src/utils/localStorageHelper.ts) / [`src/utils/tabStorageHelper.ts`](./src/utils/tabStorageHelper.ts) | Persisted state wrappers. |
| [`src/lib/utils.ts`](./src/lib/utils.ts) | `cn()` and other Tailwind/className utilities. |
| [`src/theme.ts`](./src/theme.ts) | MUI theme. |

## Key rules (when writing code in this repo)

1. **All mock "API" calls go through `src/mockData/mockDb.ts`.** Don't reach into `src/mockData/seedData.ts`'s generators directly from a component — go through a `src/functions/*` file, same as the real app's convention.
2. **One file per API call in [`src/functions/`](./src/functions/).** Name it after the action verb + entity (`addDocumentType.ts`, `getAllStates.ts`). Components import the function — they do not call `mockDb` directly.
3. **Models in [`src/models/`](./src/models/)** describe what the mock data (and the UI that renders it) actually expects — check real call sites when changing one, not just the interface declaration; this codebase has real examples of declared types drifting from what callers destructure.
4. **Gate UI through [`usePermissions`](./src/hooks/usePermissions.ts) / [`src/constants/permissions.ts`](./src/constants/permissions.ts).** Don't compare role strings inline in components.
5. **Global state goes in [`src/store/useStore.ts`](./src/store/useStore.ts) (Zustand).** Use local `useState` for component-scoped state; reach for the store when state is shared across pages or persists.
6. **Folder casing is lowercase / kebab-case** (`components`, `page-editor`, `test-editor`). Don't introduce PascalCase folders.
7. **No tests.** There is no test runner in `package.json`. If you add tests, add the runner (vitest is the obvious choice for Vite) and a `test` script in the same change.
8. **Bump `mockDb.ts`'s `STORAGE_KEY`** whenever you change the seeded data's shape — see "Demo architecture" below for why.

## Demo architecture

Every real backend call, the real identity provider, and the original branding have been
replaced:

- **Mock dataset + mock "backend" module.** `src/mockData/seedData.ts` holds every data builder
  (states/accounts/catalog/workflow entities); `src/mockData/mockDb.ts` is a singleton exposing a
  method per distinct backend operation, persisting its state to `localStorage` so edits survive
  a reload.
- **`src/functions/*` convention preserved.** Each file keeps the same exported name/signature/
  return shape it would have had calling a real HTTP client, but its body now calls into
  `mockDb` instead.
- **Auth context's shape preserved; only the identity source changed.** `AuthProvider.tsx` keeps
  the same `isAuthenticated/isLoading/user/login/logout` contract — `login(username, password)`
  checks the submitted credentials against the seeded demo accounts (`src/mockData/seedData.ts`)
  and feeds the result into the same role/permission-normalization code a real OAuth login would.
- **Storage-key versioning.** `mockDb.ts`'s `STORAGE_KEY` constant must be bumped whenever the
  seeded data's shape changes — otherwise a browser holding an older, now-incompatible
  `localStorage` snapshot will either crash rendering it or (worse) silently keep an auth session
  pointing at an account ID that no longer exists once the data regenerates. Bumping it forces a
  fresh dataset and signs out any existing session exactly once.
- **Placeholder assets are intentionally tiny.** Hand-written SVGs (`public/mock-assets/pages/`)
  and a tiny hand-built, uncompressed PDF (`public/mock-assets/sample-document.pdf`, no `pdf-lib`
  dependency) are enough to make viewers render without errors, at a few KB total.

If any of the above ever conflicts with what's actually in the repo, the repo is authoritative — update this file to match.
