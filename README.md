# DocFlow Studio

A portfolio demo of a document-template authoring tool: create document types, manage versions,
define per-field validation rules on individual pages, run test validation against mock
transaction data, triage escalations, and review a publish/sync dashboard — all backed by a
synthetic in-browser dataset instead of a real backend.

**There is no real backend, no real authentication, and no real documents anywhere in this repo.**
Every API call is served by an in-memory/`localStorage`-backed mock data layer
(`src/mockData/`), and login is a local credential check against a handful of seeded demo
accounts — no Okta, no external service, nothing to configure.

## Try it

```bash
npm install
npm run dev
```

Open the app and sign in with any of the demo accounts shown right on the login screen (each one
can switch between every role via the in-app role switcher, so one login is enough to explore the
whole app).

## What's demonstrated

- 📄 **Document type & version management** — create document types, manage multiple versions per
  type, activation/deactivation, auto-approval configuration
- ✅ **Validation rules editor** — per-field validation rules with color-coded grouping, drag
  reordering, transaction-field mapping
- 🧪 **Test validation** — run a mock extraction/validation pass against seeded transaction data
- 🚨 **Escalations** — assign/resolve workflow across a Kanban-style board
- 🔄 **Publish/sync dashboard** — review pending changes and simulate promoting them
- 👥 **Role-based access** — Admin, Developer, Compliance Trainer, Transaction Trainer,
  Production Support, and Manager roles, each gating different parts of the UI
- 🗂️ **Multi-state support** — a dozen seeded US states/Canadian provinces, each with their own
  document catalog

## Tech stack

React 18 + Vite + TypeScript, MUI v7 + Tailwind CSS v4, Zustand for state, Monaco for JSON
editing, `@react-pdf-viewer` for the document preview pane.

## Available scripts

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run lint` — run ESLint
- `npm run preview` — preview the production build

## How the mock backend works

- `src/mockData/seedData.ts` generates the dataset (states, demo accounts, document
  types/versions/pages, escalations, publish/sync tasks, transaction mappings, audit logs) once.
- `src/mockData/mockDb.ts` is a singleton that holds that dataset in memory and persists it to
  `localStorage`, so edits made in the UI survive a page reload.
- Every file under `src/functions/` (one file per "API call", mirroring the real app's
  convention) calls into `mockDb` instead of a real HTTP client.
- `src/components/auth/AuthProvider.tsx` checks submitted credentials against the seeded accounts
  and feeds the result into the same role/permission normalization logic a real OAuth login would.

See `CLAUDE.md` for more detail on the architecture and the general "convert a real app into a
backend-free demo" recipe this was built with.
