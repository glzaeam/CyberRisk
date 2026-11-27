# Implementation Plan: CyberRisk Front-End

## Overview

Implement CyberRisk as a Next.js (App Router) + TypeScript application styled with Tailwind CSS v4 in a dark neumorphic design system. Build order: bootstrap the project, then the design tokens and neumorphic utilities, then the lib layer (types, utils, mock store, auth, async API), then the reusable UI component library, then layouts and RBAC (Sidebar, RoleGate, AdminLayout, AnalystLayout), then the auth pages, then each feature page (dashboards, scanner, risk register, mitigations, residual risk, users, how-it-works). Every task builds on the previous ones and ends with the feature wired into the app's layouts and navigation. Property-based tests (Vitest + fast-check) and render tests validate the pure logic and key UI behaviors.

## Tasks

- [x] 1. Bootstrap Next.js project with TypeScript and Tailwind CSS v4
  - [x] 1.1 Scaffold the Next.js App Router project with TypeScript
    - Run `npx create-next-app@latest` with TypeScript, App Router, no src dir, and import alias `@/*`
    - Verify the project compiles with `npm run dev` (run manually)
    - _Requirements: 1.1, 1.6_

  - [x] 1.2 Install dependencies and configure Tailwind v4
    - Install `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `chart.js`, `react-chartjs-2`, `lucide-react`
    - Create `postcss.config.mjs` registering `@tailwindcss/postcss`
    - Ensure `app/globals.css` first line is `@import "tailwindcss"`
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

- [x] 2. Implement design tokens and neumorphic utilities
  - [x] 2.1 Define the `@theme` color token block in `app/globals.css`
    - Define `--color-primary` (#0A0A0A), `--color-surface`, `--color-surface-raised`, `--color-surface-inset`, `--color-shadow-dark`, `--color-shadow-light`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-risk-low`, `--color-risk-medium`, `--color-risk-high`, `--color-risk-critical`
    - Set Inter or Geist as the primary typeface; apply `--color-primary` as page background
    - _Requirements: 2.1, 2.5, 2.6_

  - [x] 2.2 Implement `.neu-raised`, `.neu-inset`, and `.neu-flat` utility classes
    - `.neu-raised`: dual box-shadow using shadow-dark/shadow-light tokens
    - `.neu-inset`: dual inset box-shadow using the same tokens
    - `.neu-flat`: no box-shadow
    - _Requirements: 2.2, 2.3, 2.4_

  - [ ] 2.3 Write unit tests for token and utility class presence
    - Smoke-assert `globals.css` contains the required tokens and `.neu-*` class definitions
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] 3. Implement the lib layer
  - [x] 3.1 Create `lib/types.ts` with all shared types
    - Define `Role`, `Severity`, `RiskStatus`, `Session`, `Risk`, `Finding`, `Mitigation`, `User`, `AuditEntry` per the design
    - _Requirements: 3.4_

  - [x] 3.2 Implement `lib/utils.ts` helpers and derived-data functions
    - `cn()` class-name helper; `computeScore(likelihood, impact)`; `severityFor(score)` with bands 1–4 low, 5–9 medium, 10–16 high, 17–25 critical; `formatRange(page, pageSize, total)`; `pageCount(total, pageSize)`; `severityDistribution(risks)`; `topRisks(risks, n)`; `nextActions(plan, n)`; auth field validators (required, email format, min length)
    - _Requirements: 3.5, 11.6_

  - [x] 3.3 Implement `lib/mock.ts` seed data and in-memory store
    - Export `findingTemplates` (≥ 10 distinct templates), `store` (risks, users, mitigations, plan, auditLog, riskAppetite), and `logAudit(action, target)`
    - Seed users `admin`/`Admin@123` (Admin) and `analyst`/`Analyst@123` (Analyst)
    - _Requirements: 3.2, 3.3, 4.6_

  - [ ] 3.4 Implement `lib/auth.ts` session management
    - `SESSION_KEY`, `getSession()` (guarded JSON.parse), `login()` (validates against seed + registered users, rejects otherwise), `signup()` (always Analyst), `signOut()`, `hasRole()`
    - _Requirements: 4.2, 4.4, 4.5, 4.6, 4.9_

  - [ ] 3.5 Implement `lib/api.ts` async data functions
    - Reads: `getRisks`, `getMitigations`, `getUsers`, `getAuditLog`, `getRiskAppetite`
    - Scanner: `runScan(url, importance)` (randomized subset of finding templates), `addFindingsToRegister(findings)`
    - Mutations (each writes store, calls `logAudit`, returns updated entity): `addRisk`, `deleteRisk`, `acceptRisk`, `revokeRisk`, `setRiskAppetite`, `addMitigationToPlan`, `updateMitigation`, `addUser`, `updateUserRole`, `deactivateUser`
    - All functions simulate ~300ms latency
    - _Requirements: 3.1, 10.3, 10.5, 11.7, 12.3, 12.4, 13.1, 13.4, 13.5, 14.4, 14.5, 14.6_

  - [ ] 3.6 Set up Vitest with fast-check and React Testing Library
    - Configure Vitest, jsdom, and @testing-library/react; add `npm test` script (single run)
    - _Requirements: 3.4, 3.5_

  - [ ] 3.7 Write property tests for score formula and severity bands
    - **Property 4: Score formula** — for any L in 1..5 and I in 1..5, `computeScore` returns L × I
    - **Validates: Requirements 11.6**

  - [ ] 3.8 Write property test for severity distribution purity
    - **Property 11 (partial): Dashboard aggregation purity** — for any risk set, `severityDistribution` sums to the total number of risks
    - **Validates: Requirements 8.1, 9.1**

  - [ ] 3.9 Write property test for scan findings pool membership
    - **Property 6: Scan findings drawn from the fixed pool** — every returned finding is a member of the templates pool; every template reachable across repeated scans
    - **Validates: Requirements 3.3, 10.3**

  - [ ] 3.10 Write property tests for pagination math
    - **Property 15: Pagination math** — page count equals ⌈n/s⌉ (0 when n=0); range string correct; page clamped to valid range
    - **Validates: Requirements 7.9**

  - [ ] 3.11 Write property test for session lifecycle
    - **Property 12: Session lifecycle** — valid credentials resolve and persist session; invalid credentials reject without writing a session
    - **Validates: Requirements 4.4, 4.5, 4.9**

  - [ ] 3.12 Write property tests for auth field validators
    - **Property 13: Inline field validation** — invalid values (whitespace-only, malformed email, short password) report errors without a form submit
    - **Validates: Requirements 4.7, 4.8_

- [ ] 4. Checkpoint - lib layer verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement the reusable UI component library
  - [ ] 5.1 Implement `Button`, `Input`, and `Select`
    - `Button`: primary/secondary/ghost variants, `loading` prop with spinner and disabled state
    - `Input` / `Select`: label, placeholder/options, error message beneath field, disabled state
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ] 5.2 Implement `Badge` and `Card`
    - `Badge`: variants low/medium/high/critical/admin/analyst mapping to risk color and role tokens
    - `Card`: `.neu-raised` surface wrapper
    - _Requirements: 7.4, 7.5_

  - [ ] 5.3 Implement `StatCard` and `Modal`
    - `StatCard`: icon + label left, numeric value right
    - `Modal`: overlay backdrop, title, close button, scrollable content
    - _Requirements: 7.6, 7.7_

  - [ ] 5.4 Implement `DataTable`, `Pagination`, and `EmptyState`
    - `DataTable`: columns + rows, center-aligned, skeleton loader when loading, `EmptyState` on error or empty
    - `Pagination`: rows-per-page selector (5/10/20), range indicator, Previous/Next in bottom-right
    - `EmptyState`: centered icon, heading, description
    - _Requirements: 7.8, 7.9, 7.10, 7.11, 7.12_

  - [ ] 5.5 Write property test for Badge variant token mapping
    - **Property 16: Badge variant token mapping** — every variant renders a non-empty class string using the corresponding color token
    - **Validates: Requirements 7.4_

  - [ ] 5.6 Write render tests for DataTable states
    - Test loading skeleton, error EmptyState, and empty EmptyState rendering
    - _Requirements: 7.10, 7.11, 7.12_

- [ ] 6. Implement layouts, Sidebar, and RBAC
  - [ ] 6.1 Implement `RoleGate` and the "No Access" page
    - `<RoleGate allow={Role[]}>` renders children iff session role is in allow; otherwise renders the friendly No Access page
    - _Requirements: 5.1, 5.2_

  - [ ] 6.2 Implement the shared `Sidebar` and `SidebarSection`
    - Role-keyed NAV config: HOME, ASSESS, TREAT, DECIDE, ADMINISTRATION, HELP for Admin; same minus ADMINISTRATION for Analyst
    - `SidebarSection` renders uppercase group title; active item (usePathname) gets `.neu-inset`; hover gets `.neu-raised`
    - Bottom panel: user name, role Badge, Sign Out button; mobile hamburger collapse below breakpoint
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_

  - [ ] 6.3 Implement `AdminLayout` and `AnalystLayout` with auth guards
    - Client layouts rendering Sidebar + main content; no session → redirect to `/login`; wrong role → No Access
    - _Requirements: 5.3, 5.5_

  - [ ] 6.4 Write property test for RoleGate membership
    - **Property 1: RoleGate membership** — children render iff role ∈ allow, for any role/allow pair
    - **Validates: Requirements 5.1, 5.2_

  - [ ] 6.5 Write render test for sidebar groups per role
    - **Property 3: Sidebar groups per role** — Admin sees all six groups; Analyst never sees ADMINISTRATION
    - **Validates: Requirements 6.1, 6.2, 6.3_

  - [ ] 6.6 Write render test for unauthenticated route redirects
    - **Property 2: Unauthenticated routes redirect** — protected routes redirect to /login with no session
    - **Validates: Requirements 5.5_

- [ ] 7. Checkpoint - component library and RBAC verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement auth pages
  - [ ] 8.1 Implement `AuthShell` shared layout and the Login page
    - `components/layout/AuthShell`: full-height dark page, wide decorative left panel, floating Card on the right
    - `/login`: username + password with show/hide toggle, submit with loading, Google mock button, forgot-password link; inline error on invalid credentials without navigation
    - _Requirements: 4.1, 4.4, 4.5, 4.7, 4.10_

  - [ ] 8.2 Implement the Sign-up and Forgot Password pages
    - `/signup`: name, email, password; successful registration creates an Analyst account
    - `/forgot-password`: email input and submission button, same AuthShell layout
    - _Requirements: 4.2, 4.3, 4.10_

  - [ ] 8.3 Write render tests for auth pages
    - Test shared AuthShell layout, inline field validation, loading/disabled submit, and invalid-credential error display
    - _Requirements: 4.1, 4.5, 4.7, 4.8, 4.10_

- [ ] 9. Implement Chart.js wrappers and the dashboards
  - [ ] 9.1 Implement `DoughnutChart` and `BarChart` wrappers
    - Dark-theme defaults in `components/charts/` using border/text tokens
    - _Requirements: 8.2, 8.3, 9.2_

  - [ ] 9.2 Implement the Admin Dashboard (`/admin`)
    - Four StatCards (total risks, open mitigations, accepted risks, critical risks), severity doughnut, risks-per-asset bar chart, Top Risks panel (top 5 by score with severity Badge), Accepted Risks panel, last 10 audit entries
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [ ] 9.3 Implement the Analyst Dashboard (`/analyst`)
    - Three StatCards (total risks, open mitigations, risks pending review), severity doughnut, Next Actions list (5 most urgent open mitigations)
    - _Requirements: 9.1, 9.2, 9.3_

  - [ ] 9.4 Write property test for dashboard aggregation purity
    - **Property 11: Dashboard aggregation purity** — stat counts match filters; topRisks equals first five by score desc; nextActions equals first five open by dueDate asc; severity distribution sums to total
    - **Validates: Requirements 8.1, 8.4, 8.5, 9.1, 9.3_

- [ ] 10. Implement the System Scanner page
  - [ ] 10.1 Build the scanner form and results flow
    - `/analyst/scanner`: URL input, importance select (1–5), permission checkbox, Scan button; unchecked checkbox → inline error, no scan; valid scan → loading → findings table (Name, Severity, Description, selection checkbox) via `runScan`
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ] 10.2 Wire "Add selected to Risk Register"
    - Selected findings become new risks via `addFindingsToRegister`; success confirmation shown
    - _Requirements: 10.5_

  - [ ] 10.3 Write render test for scanner checkbox validation
    - Test that scan is blocked with an inline error when the permission checkbox is unchecked
    - _Requirements: 10.2_

  - [ ] 10.4 Write property test for selected findings to register entries
    - **Property 7: Selected findings become register entries** — risk count increases by selection size; new risks carry source name, severity, description
    - **Validates: Requirements 10.5_

- [ ] 11. Implement the Risk Register page
  - [ ] 11.1 Build the risks DataTable with search, filters, and details modal
    - `/analyst/risk-register`: DataTable (Risk Name, Asset, Likelihood, Impact, Score, Severity, Status, Actions), real-time name search, Severity and Status filters, details Modal with all fields
    - _Requirements: 11.1, 11.2, 11.3, 11.4_

  - [ ] 11.2 Implement `AddRiskForm` with live score preview
    - `components/forms/AddRiskForm`: Name, Asset, Description, Likelihood (1–5), Impact (1–5), Category; live score preview via `computeScore`; submission adds risk and refreshes table
    - _Requirements: 11.5, 11.6, 11.7_

  - [ ] 11.3 Add Admin-gated delete action
    - Delete action on each row wrapped in `<RoleGate allow={["admin"]}>`, confirmation Modal, removal via `deleteRisk`
    - _Requirements: 11.8, 5.4_

  - [ ] 11.4 Write property test for risk-set filtering
    - **Property 5: Risk-set filtering** — displayed rows are exactly risks matching search (case-insensitive), severity, and status filters
    - **Validates: Requirements 11.1, 11.2, 11.3_

  - [ ] 11.5 Write property test for adding a risk refreshes the register
    - **Property 18: Adding a risk refreshes the register** — store grows by one; new risk's fields match the form input
    - **Validates: Requirements 11.7_

- [ ] 12. Implement the Mitigations page
  - [ ] 12.1 Build the Recommended Fixes and Mitigation Plan tables
    - `/analyst/mitigations`: Recommended Fixes ranked by controls gain with "+" action; Mitigation Plan (Name, Status, Due Date, Controls Gain)
    - _Requirements: 12.1, 12.2_

  - [ ] 12.2 Implement plan add and inline updates
    - "+" moves a mitigation from Recommended Fixes to the Plan via `addMitigationToPlan`; inline status Select and due-date Input update via `updateMitigation`
    - _Requirements: 12.3, 12.4_

  - [ ] 12.3 Write property test for recommended fix moving to plan
    - **Property 8: Recommended fix moves to the plan** — after "+", the mitigation is in the plan and absent from Recommended Fixes, never both, never neither
    - **Validates: Requirements 12.1, 12.2, 12.3_

  - [ ] 12.4 Write property test for plan entry updates persisting
    - **Property 9: Plan entry updates persist** — Status/Due Date updates persist to the store and reflect on refresh
    - **Validates: Requirements 12.4_

- [ ] 13. Implement the Residual Risk page
  - [ ] 13.1 Build the residual risk table with role-gated controls
    - `/analyst/residual-risk`: risks table with residual score and status; Accept/Revoke buttons rendered only for Admin (absent, not disabled, for Analyst); Analyst sees read-only table
    - _Requirements: 13.2, 13.3, 5.4_

  - [ ] 13.2 Implement accept/revoke and risk appetite configuration
    - Accept sets status "Accepted" via `acceptRisk` and moves to accepted panel; Revoke restores "Open" via `revokeRisk`; Admin-only appetite control persists via `setRiskAppetite`
    - _Requirements: 13.1, 13.4, 13.5_

  - [ ] 13.3 Write property test for accept/revoke round trip
    - **Property 10: Accept/revoke round trip** — accept → "Accepted" + accepted panel; revoke → "Open" + main table; other fields unchanged
    - **Validates: Requirements 13.4, 13.5_

  - [ ] 13.4 Write property test for admin-only control gating
    - **Property 14: Admin-only controls gated by role** — accept/revoke and appetite controls present iff role is Admin
    - **Validates: Requirements 5.4, 13.1, 13.3_

- [ ] 14. Implement the Users Management page
  - [ ] 14.1 Build the users table with inline role select and deactivate
    - `/admin/users` under `app/(admin)/admin/`: DataTable (Name, Email, Role, Status, Actions); inline role Select persists via `updateUserRole`; Deactivate sets Inactive via `deactivateUser`
    - _Requirements: 14.1, 14.2, 14.5, 14.6_

  - [ ] 14.2 Implement `AddUserForm` modal
    - `components/forms/AddUserForm`: Name, Email, Role (Admin/Analyst), Password; submission adds user via `addUser` and refreshes the table
    - _Requirements: 14.3, 14.4_

  - [ ] 14.3 Write property test for user management mutations
    - **Property 17: User management mutations** — role change persists immediately; deactivate sets "Inactive" and reflects in table; valid add appends exactly one row
    - **Validates: Requirements 14.4, 14.5, 14.6_

- [ ] 15. Implement the How It Works page and final wiring
  - [ ] 15.1 Build the How It Works page
    - `/analyst/how-it-works`, accessible to both roles: numbered steps for Scan, Register Risk, Plan Mitigations, Review Residual Risk, Accept/Report, each with a numbered indicator, title, and description
    - _Requirements: 15.1, 15.2, 15.3_

  - [ ] 15.2 Verify code organization and route wiring
    - Confirm `app/` groups ((auth), (admin)/admin, (analyst)/analyst), components under ui/layout/charts/forms/tables, and `lib/` contains exactly api.ts, auth.ts, types.ts, utils.ts, mock.ts; confirm all sidebar links resolve to implemented routes
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7_

- [ ] 16. Final checkpoint - all tests pass and app is wired
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate the universal correctness properties from the design document; unit and render tests validate examples and edge cases
- Do not run `npm run dev` as a blocking step; instruct the user to run it manually for smoke checks

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3"] },
    { "id": 5, "tasks": ["3.4", "3.5", "3.6"] },
    { "id": 6, "tasks": ["3.7", "3.8", "3.9", "3.10", "3.11", "3.12"] },
    { "id": 7, "tasks": ["4"] },
    { "id": 8, "tasks": ["5.1", "5.2"] },
    { "id": 9, "tasks": ["5.3", "5.4"] },
    { "id": 10, "tasks": ["5.5", "5.6"] },
    { "id": 11, "tasks": ["6.1", "6.2"] },
    { "id": 12, "tasks": ["6.3", "6.4", "6.5", "6.6"] },
    { "id": 13, "tasks": ["7"] },
    { "id": 14, "tasks": ["8.1"] },
    { "id": 15, "tasks": ["8.2"] },
    { "id": 16, "tasks": ["8.3"] },
    { "id": 17, "tasks": ["9.1"] },
    { "id": 18, "tasks": ["9.2", "9.3"] },
    { "id": 19, "tasks": ["9.4"] },
    { "id": 20, "tasks": ["10.1"] },
    { "id": 21, "tasks": ["10.2"] },
    { "id": 22, "tasks": ["10.3", "10.4"] },
    { "id": 23, "tasks": ["11.1"] },
    { "id": 24, "tasks": ["11.2"] },
    { "id": 25, "tasks": ["11.3"] },
    { "id": 26, "tasks": ["11.4", "11.5"] },
    { "id": 27, "tasks": ["12.1"] },
    { "id": 28, "tasks": ["12.2"] },
    { "id": 29, "tasks": ["12.3", "12.4"] },
    { "id": 30, "tasks": ["13.1"] },
    { "id": 31, "tasks": ["13.2"] },
    { "id": 32, "tasks": ["13.3", "13.4"] },
    { "id": 33, "tasks": ["14.1"] },
    { "id": 34, "tasks": ["14.2"] },
    { "id": 35, "tasks": ["14.3"] },
    { "id": 36, "tasks": ["15.1"] },
    { "id": 37, "tasks": ["15.2"] },
    { "id": 38, "tasks": ["16"] }
  ]
}
```
