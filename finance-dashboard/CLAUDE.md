# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start Vite dev server (localhost:8000)
npm run build      # Type-check with tsc then build for production
npm run lint       # ESLint across all source files
npm run preview    # Serve the production build locally
```

No test runner is configured — there are no test files in this project.

## Architecture

Single-page app with React 18 + Vite + TypeScript (strict). All state persists to `localStorage` via Zustand's `persist` middleware.

### Routing & Auth

- `src/app/router.tsx` — `createBrowserRouter` config. Dashboard and Transactions pages are `React.lazy`-loaded behind `<Suspense>`.
- Auth is **mock only**: hardcoded credentials checked in `authStore.ts` with a 600ms simulated delay. No real backend.
- `ProtectedRoute` wraps all authenticated routes. Unauthenticated users are redirected to `/login`.
- Route layout: `/login` (public) → `ProtectedRoute` → `AppLayout` (header + sidebar + `<Outlet>`) → page routes.

### State Stores (`src/stores/`)

Two Zustand stores, both persisted:

- **`authStore`** (`finance-auth` key) — user, isAuthenticated, login/logout actions.
- **`transactionStore`** (`finance-transactions` key) — raw `Transaction[]` plus computed selectors (`totalIncome`, `totalExpenses`, `transactionsByCategory`, `topSubcategories`, `monthlyTrend`). Selectors are methods on the store, not selectors in the Zustand sense — they call `get()` internally. `Date` objects are revived from JSON strings in `onRehydrateStorage`.

Deduplication on import uses `date|amount|note` composite key to prevent duplicate uploads.

### Data Flow for Excel Import

`UploadZone` → `excelParser.parse(file)` (SheetJS, `src/lib/parsers/excelParser.ts`) → `addTransactions()` on the store.

Required Excel columns: `Date`, `Account`, `Category`, `Subcategory`, `Note`, `INR`, `Income/Expense`. Date format expected: `DD-MM-YYYY HH:mm:ss`.

### UI Components

- **`src/components/ui/`** — Hand-written Shadcn-style primitives (Button, Card, Input, Label, Badge, Alert, Dialog, Select, Skeleton). Uses CVA + `clsx` + `tailwind-merge` via `cn()` from `src/lib/utils.ts`. **Do not replace with Radix UI or the shadcn CLI** — these are intentionally hand-crafted.
- **`src/components/shared/`** — AppLayout, Header, Sidebar, ThemeProvider, ErrorBoundary. ThemeProvider reads `prefers-color-scheme` and persists to localStorage.

### Theming

Tailwind uses `darkMode: 'class'`. All colors are CSS custom properties defined in `src/styles/globals.css` (`:root` and `.dark` blocks) and consumed via `hsl(var(--token))` in `tailwind.config.js`. Chart components use these same tokens in tooltip `contentStyle`.

### Path Aliases

`@/` maps to `src/`. Configured in both `vite.config.ts` (for bundling) and `tsconfig.app.json` (for type checking).

### Formatters

`src/lib/formatters.ts` — `formatCurrency` uses `en-IN` locale with INR currency. All monetary display goes through this function.

### Feature Folders

Each feature (`auth`, `dashboard`, `transactions`) has its own folder under `src/features/` with an `index.ts` barrel export. The `investments` feature folder exists but is a placeholder (greyed out in the sidebar).
