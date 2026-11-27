# Design Document

## Overview

CyberRisk is a front-end-only web application for cyber risk assessment and management. It is a Next.js (App Router) application written in TypeScript, styled with Tailwind CSS v4 using a dark neumorphic design system. All data flows through an async mock API layer (`lib/api.ts`) backed by an in-memory store seeded from `lib/mock.ts`, so the data layer can be swapped for a real backend without touching pages or components. Two roles — Admin and Analyst — gate pages and actions via a client-side RBAC mechanism. Sessions persist in `localStorage`.

## Architecture

### High-Level Structure

```
app/                    # Next.js App Router pages
  (auth)/               # login, signup, forgot-password (public)
  (admin)/admin/        # Admin-only route segment
  (analyst)/analyst/    # Analyst-accessible route segment
components/
  ui/                   # Button, Input, Select, Badge, Card, StatCard, Modal,
                        # DataTable, Pagination, EmptyState
  layout/               # Sidebar, AdminLayout, AnalystLayout, RoleGate
  charts/               # DoughnutChart, BarChart (Chart.js wrappers)
  forms/                # AddRiskForm, AddUserForm, AuthForms
  tables/               # RisksTable, MitigationsTable, UsersTable
lib/
  api.ts                # async data functions (no fixtures inline)
  auth.ts               # session, login/logout, role helpers
  mock.ts               # seed data, finding pool, users, audit log
  types.ts              # shared types
  utils.ts              # cn(), score/ severity helpers, formatters
```

### Application Flow

1. Unauthenticated users land on `/login`. `lib/auth.ts` reads the session from `localStorage`.
2. Layouts (`AdminLayout`, `AnalystLayout`) check the session; missing session redirects to `/login`; wrong-role navigation renders the "No Access" page.
3. Pages call async functions from `lib/api.ts` (e.g. `getRisks()`, `runScan()`, `updateRiskStatus()`), render loading skeletons via `DataTable`'s loading state, and mutate the in-memory store on user actions.

### Client-Side Data Store

Because there is no backend, `lib/mock.ts` exports a module-level mutable store:

```typescript
// lib/mock.ts
import type { Risk, User, Mitigation, AuditEntry, Finding } from "./types";

export const findingTemplates: Finding[] = [/* ≥ 10 distinct templates */];

export const store = {
  risks: [...seedRisks],
  users: [...seedUsers],
  mitigations: [...seedMitigations],
  plan: [...seedPlan],
  auditLog: [...seedAuditLog],
  riskAppetite: 12,
};

export function logAudit(action: string, target: string) {
  store.auditLog.unshift({ id: crypto.randomUUID(), action, target, at: new Date().toISOString() });
}
```

`lib/api.ts` wraps every read and mutation of `store` in async functions with a short simulated latency (`await delay(300)`), so components are written exactly as they would be against a real HTTP backend. When a real backend arrives, only `api.ts` changes.

## Components and Interfaces

### Types (`lib/types.ts`)

```typescript
export type Role = "admin" | "analyst";
export type Severity = "low" | "medium" | "high" | "critical";
export type RiskStatus = "open" | "mitigated" | "accepted";

export interface Session { name: string; email: string; role: Role }

export interface Risk {
  id: string;
  name: string;
  asset: string;
  description: string;
  likelihood: number; // 1..5
  impact: number;     // 1..5
  score: number;      // likelihood * impact
  severity: Severity;
  category: string;
  status: RiskStatus;
  residualScore: number; // score - applied controls gain
}

export interface Finding {
  id: string;
  name: string;
  severity: Severity;
  description: string;
}

export interface Mitigation {
  id: string;
  name: string;
  riskId: string;
  controlsGain: number;
  status: "planned" | "in-progress" | "completed";
  dueDate: string;
  inPlan: boolean;
}

export interface User {
  id: string; name: string; email: string;
  role: Role; status: "active" | "inactive"; password: string;
}

export interface AuditEntry { id: string; action: string; target: string; at: string }
```

### Utilities (`lib/utils.ts`)

```typescript
export function cn(...classes: (string | false | undefined)[]): string;

// Score = Likelihood × Impact  (Requirement 11.6)
export function computeScore(likelihood: number, impact: number): number {
  return likelihood * impact;
}

// Severity bands: 1–4 low, 5–9 medium, 10–16 high, 17–25 critical
export function severityFor(score: number): Severity;

export function formatRange(page: number, pageSize: number, total: number): string; // "1–10 of 42"
export function pageCount(total: number, pageSize: number): number; // ceil(total/pageSize)
```

### Auth (`lib/auth.ts`)

```typescript
export const SESSION_KEY = "cyberrisk.session";

export function getSession(): Session | null;       // reads localStorage, JSON parse guarded
export function login(username: string, password: string): Promise<Session>; // resolves or rejects
export function signup(name: string, email: string, password: string): Promise<Session>; // always Analyst
export function signOut(): void;                     // removes key
export function hasRole(session: Session | null, ...roles: Role[]): boolean;
```

Valid credentials: `admin` / `Admin@123` (Admin) and `analyst` / `Analyst@123` (Analyst). `login` simulates latency, then checks the credential table (seed users plus registered users) and rejects everything else.

### API (`lib/api.ts`) — selected signatures

```typescript
// Reads
export async function getRisks(): Promise<Risk[]>;
export async function getMitigations(): Promise<Mitigation[]>;
export async function getUsers(): Promise<User[]>;
export async function getAuditLog(): Promise<AuditEntry[]>;
export async function getRiskAppetite(): Promise<number>;

// Scanner
export async function runScan(url: string, importance: number): Promise<Finding[]>;
export async function addFindingsToRegister(findings: Finding[]): Promise<Risk[]>;

// Mutations
export async function addRisk(input: Omit<Risk, "id" | "score" | "severity" | "status" | "residualScore">): Promise<Risk>;
export async function deleteRisk(id: string): Promise<void>;
export async function acceptRisk(id: string): Promise<Risk>;
export async function revokeRisk(id: string): Promise<Risk>;
export async function setRiskAppetite(threshold: number): Promise<number>;
export async function addMitigationToPlan(id: string): Promise<Mitigation>;
export async function updateMitigation(id: string, patch: Partial<Mitigation>): Promise<Mitigation>;
export async function addUser(input: Omit<User, "id">): Promise<User>;
export async function updateUserRole(id: string, role: Role): Promise<User>;
export async function deactivateUser(id: string): Promise<User>;
```

Every mutation writes to `store`, calls `logAudit`, and returns the updated entity so callers can refresh state.

### RoleGate and Layouts

```tsx
// components/layout/RoleGate.tsx
"use client";
export function RoleGate({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const session = getSession();
  if (!session || !allow.includes(session.role)) return <NoAccess />;
  return <>{children}</>;
}
```

`AdminLayout` and `AnalystLayout` both render the shared `Sidebar` plus a main content area. Each layout checks the session before rendering: no session → redirect (`router.replace("/login")` in a client layout, since route groups use client components for this mock app); session with mismatched role → `<NoAccess />`.

### Sidebar

A single `Sidebar` component consumes a role-keyed navigation config:

```typescript
const NAV: Record<Role, NavGroup[]> = {
  admin: [
    { title: "Home", items: [{ href: "/admin", label: "Dashboard", icon: Home }] },
    { title: "Assess", items: [{ href: "/analyst/scanner", label: "System Scanner", icon: Radar }] },
    { title: "Treat", items: [/* Mitigations */] },
    { title: "Decide", items: [/* Residual Risk */] },
    { title: "Administration", items: [/* Users */] },
    { title: "Help", items: [{ href: "/analyst/how-it-works", label: "How It Works" }] },
  ],
  analyst: [/* same minus Administration */],
};
```

Group titles render uppercase via `<SidebarSection title>`. Active item (matched with `usePathname()`) gets `.neu-inset`; inactive items get `.neu-raised` on hover. The bottom shows the user name, a role `<Badge>`, and a Sign Out button. Below the mobile breakpoint the sidebar collapses behind a hamburger toggle.

### UI Component Library (`components/ui/`)

| Component | Key props | Behavior |
|---|---|---|
| `Button` | `variant: "primary" \| "secondary" \| "ghost"`, `loading`, `disabled` | Spinner + disabled while `loading` |
| `Input` | `label`, `error`, `disabled`, `type` | Error text rendered beneath field |
| `Select` | `label`, `options`, `error`, `disabled` | Same error pattern |
| `Badge` | `variant: Severity \| "admin" \| "analyst"` | Maps to `--color-risk-*` / role tokens |
| `Card` | `className` | `.neu-raised` surface |
| `StatCard` | `label`, `icon`, `value` | Icon+label left, value right |
| `Modal` | `open`, `onClose`, `title` | Overlay, close button, scrollable body |
| `DataTable` | `columns`, `rows`, `loading`, `error`, `emptyMessage` | Center-aligned table; delegates to Pagination |
| `Pagination` | `page`, `pageSize`, `total`, `onChange` | 5/10/20 selector, range string, Prev/Next |
| `EmptyState` | `icon`, `heading`, `description` | Centered; used by DataTable for empty and error |

`Badge` variant mapping is centralized so severity colors come only from the `@theme` tokens.

### Charts (`components/charts/`)

Thin wrappers around `react-chartjs-2` with dark-theme defaults (grid/border colors from `--color-border`, muted tick labels). `DoughnutChart` takes `labels` and `data`; `BarChart` takes `labels` and `data`. Chart data is computed in the page from the risk set.

### Pages

**Auth pages** (`/login`, `/signup`, `/forgot-password`) share `components/layout/AuthShell`: a full-height dark grid with a wide decorative left panel (product tagline, subtle radial glow) and a `Card` on the right containing the form. Forms validate inline on blur and on change after first error, using pure validators in `lib/utils.ts` (required, email format, min length). The login submit button uses `Button loading` to prevent duplicate submissions.

**Scanner** (`/analyst/scanner`): URL input, importance `Select` (1–5), permission checkbox, Scan button. Checkbox unchecked on submit → inline error, no scan. Valid scan → loading state → findings table with selection checkboxes and "Add selected to Risk Register".

**Risk Register** (`/analyst/risk-register`): `DataTable` with the eight required columns, name search, Severity and Status filters, details `Modal`, and an `AddRiskForm` with live score preview (`computeScore`) updating on each Likelihood/Impact change. Delete action is wrapped in `<RoleGate allow={["admin"]}>` per row and confirmed in a `Modal`.

**Mitigations** (`/analyst/mitigations`): two tables — Recommended Fixes (sorted by controls gain, "+" action) and Mitigation Plan (Name, Status, Due Date, Controls Gain) with inline status `Select` and due-date `Input` updates.

**Residual Risk** (`/analyst/residual-risk`): risk appetite control (Admin only, persisted via `setRiskAppetite`), risks table with residual score and Accept/Revoke buttons shown only to Admin; Analyst sees the same table read-only.

**Users** (`/admin/users`): `DataTable` of users, `AddUserForm` modal, inline role `Select` per row, Deactivate button.

**Dashboards**: Admin shows 4 StatCards, doughnut severity distribution, bar chart risks per asset, Top Risks panel (top 5 by score), Accepted Risks panel, and the last 10 audit entries. Analyst shows 3 StatCards, the doughnut, and a Next Actions list (5 most urgent open mitigations by due date).

## Data Models

The in-memory store shapes are given in the types above. Derived data (stat counts, severity distribution, top risks, accepted list) is computed by pure functions in `lib/utils.ts` so they can be property-tested independently of rendering:

```typescript
export function severityDistribution(risks: Risk[]): Record<Severity, number>;
export function topRisks(risks: Risk[], n: number): Risk[];   // sorted by score desc
export function nextActions(plan: Mitigation[], n: number): Mitigation[]; // open, by dueDate asc
```

## Error Handling

- **API layer**: every `lib/api.ts` function resolves typed results; `login` rejects on bad credentials; mutation functions throw on unknown ids. Simulated latency makes loading states real.
- **DataTable**: `loading` renders a skeleton loader over row height; `error` renders `EmptyState` with the error message; empty rows render `EmptyState`.
- **Forms**: field-level validation errors render beneath inputs; submit buttons disable during in-flight submissions; invalid submissions never navigate or mutate the store.
- **Session**: `getSession` guards `JSON.parse` with try/catch and treats malformed entries as logged out; unauthenticated access to any protected route redirects to `/login`.
- **RBAC**: `RoleGate` and layout-level role checks render the friendly "No Access" page rather than leaking protected content.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: RoleGate membership

*For any* current session role and *any* `allow` array, the `<RoleGate>` component renders its children **if and only if** the session role is a member of the `allow` array; otherwise it renders the "No Access" page.

**Validates: Requirements 5.1, 5.2**

### Property 2: Unauthenticated routes redirect

*For any* protected route in the application, when no session exists in localStorage, navigating to that route results in a redirect to `/login` and the protected content is never rendered.

**Validates: Requirements 5.5**

### Property 3: Sidebar groups per role

*For any* authenticated user, the sidebar renders exactly the ordered group list for that user's role: all six groups (HOME, ASSESS, TREAT, DECIDE, ADMINISTRATION, HELP) for Admin, and the same groups minus ADMINISTRATION for Analyst; the ADMINISTRATION group is never visible to an Analyst.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 4: Score formula

*For any* Likelihood value L in 1..5 and *any* Impact value I in 1..5, the risk score equals L × I, and the live score preview in the Add Risk form always equals the product of the currently entered values.

**Validates: Requirements 11.6**

### Property 5: Risk-set filtering

*For any* risk set, *any* search string, *any* selected severity, and *any* selected status, the rows displayed in the Risk Register are exactly those risks whose name contains the search string (case-insensitive) and whose severity and status match the selected filters.

**Validates: Requirements 11.1, 11.2, 11.3**

### Property 6: Scan findings drawn from the fixed pool

*For any* scan execution, every finding in the returned results is a member of the fixed pool of at least ten distinct finding templates, and every template is reachable across repeated scans.

**Validates: Requirements 3.3, 10.3**

### Property 7: Selected findings become register entries

*For any* set of selected scan findings, clicking "Add selected to Risk Register" increases the risk count by the number of selected findings, and each new risk carries its source finding's name, severity, and description.

**Validates: Requirements 10.5**

### Property 8: Recommended fix moves to the plan

*For any* recommended mitigation, after the "+" action is applied, that mitigation appears in the Mitigation Plan table and no longer appears in the Recommended Fixes table — it is in exactly one of the two tables, never both and never neither.

**Validates: Requirements 12.1, 12.2, 12.3**

### Property 9: Plan entry updates persist

*For any* mitigation plan entry, updating its Status or Due Date (inline or via modal) persists to the data store and the table reflects the new values on refresh.

**Validates: Requirements 12.4**

### Property 10: Accept/revoke round trip

*For any* risk, accepting it sets its status to "Accepted" and moves it to the accepted-risks panel; subsequently revoking it restores its status to "Open" and returns it to the main table, leaving all other risk fields unchanged.

**Validates: Requirements 13.4, 13.5**

### Property 11: Dashboard aggregation purity

*For any* risk set and mitigation plan, dashboard derived values are pure functions of the data: stat counts match their filters (total, open mitigations, accepted, critical, pending review), the Top Risks panel equals the first five risks sorted by score descending, the Next Actions list equals the first five open mitigations sorted by due date ascending, and the severity distribution sums to the total number of risks.

**Validates: Requirements 8.1, 8.4, 8.5, 9.1, 9.3**

### Property 12: Session lifecycle

*For any* valid credential pair, login resolves with a session containing the user's name, email, and role and persists it to localStorage; *for any* invalid credential pair, login rejects, an inline error is displayed, no session is written, and no navigation occurs; *for any* authenticated session, Sign Out removes the session key and redirects to `/login`.

**Validates: Requirements 4.4, 4.5, 4.9**

### Property 13: Inline field validation

*For any* invalid auth field value (empty or whitespace-only text, malformed email, too-short password), the validation layer reports an error for that field and submission is blocked, without requiring a form submit to surface the error.

**Validates: Requirements 4.7, 4.8**

### Property 14: Admin-only controls gated by role

*For any* authenticated user, the Users Management page, risk delete controls, risk accept/revoke controls, and risk appetite configuration are present and interactive if and only if the user's role is Admin; for any non-Admin role these controls are absent (not merely disabled).

**Validates: Requirements 5.4, 13.1, 13.3, 14.1**

### Property 15: Pagination math

*For any* total row count n ≥ 0, page size s ∈ {5, 10, 20}, and current page p, the page count equals ⌈n/s⌉ (0 when n = 0), the range indicator displays the correct "start–end of n" string for the page, and p is clamped to the valid page range with Previous/Next disabled at the boundaries.

**Validates: Requirements 7.9**

### Property 16: Badge variant token mapping

*For any* Badge variant, the rendered classes use the color token corresponding to that variant (`--color-risk-low|medium|high|critical` for severity variants, role tokens for `admin`/`analyst`), and every variant renders with a non-empty class string.

**Validates: Requirements 7.4**

### Property 17: User management mutations

*For any* user in the data store, changing their role via the row dropdown persists immediately, and deactivating an active user sets their status to "Inactive" and is reflected in the table; adding a user with valid required fields appends exactly one row.

**Validates: Requirements 14.4, 14.5, 14.6**

### Property 18: Adding a risk refreshes the register

*For any* completed Add Risk submission with all required fields valid, the data store contains one more risk than before, the new risk's fields match the form input, and the table view reflects the addition.

**Validates: Requirements 11.7**

## Testing Strategy

**Property-based tests** (Vitest + fast-check, min 100 iterations each) cover the pure logic in `lib/utils.ts`, `lib/auth.ts` validators, and the `lib/api.ts` store mutations run against generated inputs. Each is tagged `Feature: cyberrisk-frontend, Property {n}: {text}`.

**Example-based unit / render tests** (Vitest + React Testing Library) cover UI components, page structure, role-gated rendering for each concrete role, auth pages' shared layout, and scanner checkbox validation.

**Smoke checks** verify bootstrap: `npm run dev` compiles cleanly, dependency list correct, `globals.css` first line is `@import "tailwindcss"`, and the `lib/` directory contains exactly the five specified files.
