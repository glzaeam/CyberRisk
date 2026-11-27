# Requirements Document

## Introduction

CyberRisk is a front-end web application for cyber risk assessment and management. It is built on Next.js (App Router) with TypeScript and Tailwind CSS v4, using a dark neumorphic design system. The application supports two roles — Admin and Analyst — and provides tools for scanning systems, managing a risk register, planning mitigations, reviewing residual risk, and administering users. All data is served through async mock functions in `lib/api.ts` with no real backend, making the data layer swappable. Session state is persisted in localStorage.

## Glossary

- **CyberRisk**: The web application described in this document.
- **Admin**: A privileged user role with access to all features including user management, risk acceptance/revocation, and risk appetite configuration.
- **Analyst**: A standard user role with access to scanning, risk register, mitigations, and read-only residual risk views.
- **Risk Register**: The central repository of identified cyber risks, each with a likelihood, impact, and computed score.
- **Residual Risk**: The remaining risk after mitigations have been applied.
- **Risk Appetite**: The maximum acceptable residual risk score configured by an Admin.
- **Mitigation**: A recommended remediation action for a risk, with a status, due date, and expected controls gain.
- **Scanner**: A mock tool that accepts a URL and importance rating and returns randomized findings from a fixed pool.
- **Session**: The authenticated user's identity and role, persisted in localStorage.
- **RBAC**: Role-Based Access Control — the mechanism that restricts page and action access by role.
- **RoleGate**: A React component that conditionally renders its children based on the current user's role.
- **Neumorphic / Soft UI**: A design style using layered box-shadows (dark and light) on a mid-tone background to create raised or inset surface effects.
- **neu-raised**: A Tailwind utility class applying the raised neumorphic box-shadow.
- **neu-inset**: A Tailwind utility class applying the inset neumorphic box-shadow.
- **neu-flat**: A Tailwind utility class applying no shadow (flat neumorphic surface).
- **StatCard**: A reusable UI component displaying a label, an icon, and a numeric metric.
- **DataTable**: A reusable UI component for tabular data with pagination, search, and filter controls.
- **SidebarSection**: A reusable component rendering a grouped set of sidebar navigation items under an uppercase section title.

---

## Requirements

### Requirement 1: Project Bootstrap and Tech Stack

**User Story:** As a developer, I want a correctly bootstrapped Next.js App Router project with TypeScript and Tailwind CSS v4, so that the application compiles and runs without errors from a fresh checkout.

#### Acceptance Criteria

1. THE CyberRisk application SHALL be scaffolded as a Next.js project using the App Router with TypeScript enabled.
2. THE CyberRisk application SHALL install `tailwindcss`, `@tailwindcss/postcss`, and `postcss` as dependencies.
3. THE CyberRisk application SHALL include a `postcss.config.mjs` file that registers `@tailwindcss/postcss` as a plugin.
4. THE CyberRisk application SHALL include an `app/globals.css` file whose first line is `@import "tailwindcss"`.
5. THE CyberRisk application SHALL install `chart.js`, `react-chartjs-2`, and `lucide-react` as dependencies.
6. WHEN `npm run dev` is executed, THE CyberRisk application SHALL start without compilation errors.

---

### Requirement 2: Design System and Theming

**User Story:** As a designer, I want a single source-of-truth color token system and neumorphic utility classes, so that every surface in the application looks visually consistent.

#### Acceptance Criteria

1. THE CyberRisk application SHALL define all color tokens in `app/globals.css` inside a Tailwind v4 `@theme` block, including `--color-primary`, `--color-surface`, `--color-surface-raised`, `--color-surface-inset`, `--color-shadow-dark`, `--color-shadow-light`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-risk-low`, `--color-risk-medium`, `--color-risk-high`, and `--color-risk-critical`.
2. THE CyberRisk application SHALL define a `.neu-raised` CSS class applying a dual box-shadow using `--color-shadow-dark` and `--color-shadow-light` to create a raised surface effect.
3. THE CyberRisk application SHALL define a `.neu-inset` CSS class applying a dual inset box-shadow using `--color-shadow-dark` and `--color-shadow-light` to create a recessed surface effect.
4. THE CyberRisk application SHALL define a `.neu-flat` CSS class applying no box-shadow.
5. THE CyberRisk application SHALL use Inter or Geist as the primary typeface throughout all pages.
6. THE CyberRisk application SHALL apply `--color-primary` (#0A0A0A) as the page background color.

---

### Requirement 3: Mock Data Layer

**User Story:** As a developer, I want all application data served through async functions in `lib/api.ts`, so that the data layer can be replaced by a real backend without changing any page or component code.

#### Acceptance Criteria

1. THE CyberRisk application SHALL expose all data-fetching and data-mutation operations as async functions exported from `lib/api.ts`.
2. THE CyberRisk application SHALL store all mock data and seed values in `lib/mock.ts`, keeping `lib/api.ts` free of inline fixture data.
3. THE Scanner mock SHALL return a randomized subset of findings from a fixed pool of at least ten distinct finding templates each time a scan is executed.
4. THE CyberRisk application SHALL define all shared TypeScript types and interfaces in `lib/types.ts`.
5. THE CyberRisk application SHALL provide utility functions (formatting, scoring, class-name helpers) in `lib/utils.ts`.

---

### Requirement 4: Authentication and Session Management

**User Story:** As a user, I want to log in with a username and password, so that I can access the features appropriate to my role.

#### Acceptance Criteria

1. THE CyberRisk application SHALL provide a Login page at `/login` with a username field, a password field with a show/hide toggle, a primary submit button, a Google sign-in button (non-functional mock), and a link to the Forgot Password page.
2. THE CyberRisk application SHALL provide a Sign-up page at `/signup` with fields for name, email, and password, where successful registration always creates an Analyst account.
3. THE CyberRisk application SHALL provide a Forgot Password page at `/forgot-password` with an email input and a submission button.
4. WHEN a user submits the Login form with valid credentials, THE CyberRisk application SHALL persist a session object containing the user's name, email, and role to localStorage and redirect to the appropriate dashboard.
5. WHEN a user submits the Login form with invalid credentials, THE CyberRisk application SHALL display an inline error message without navigating away.
6. THE CyberRisk application SHALL recognize `admin` / `Admin@123` as a valid Admin credential and `analyst` / `Analyst@123` as a valid Analyst credential.
7. WHILE a form submission is in progress, THE CyberRisk application SHALL display a loading indicator on the submit button and disable the button to prevent duplicate submissions.
8. THE CyberRisk application SHALL validate all auth form fields inline, displaying error messages beneath each field without requiring a full form submission.
9. WHEN a user clicks Sign Out, THE CyberRisk application SHALL remove the session from localStorage and redirect to the Login page.
10. THE CyberRisk application SHALL share an identical visual layout across the Login, Sign-up, and Forgot Password pages: a dark full-height page divided into a wide decorative left panel and a floating card on the right containing the form.

---

### Requirement 5: Role-Based Access Control

**User Story:** As a system owner, I want pages and actions to be restricted by role, so that Analysts cannot perform Admin-only operations.

#### Acceptance Criteria

1. THE CyberRisk application SHALL define a `<RoleGate allow={string[]}>` component that renders its children only when the current session role is included in the `allow` array.
2. WHEN a user navigates to a route outside their permitted role, THE CyberRisk application SHALL display a friendly "No Access" page instead of the requested content.
3. THE CyberRisk application SHALL group Admin pages under the `app/(admin)/admin/` route segment and Analyst pages under the `app/(analyst)/analyst/` route segment.
4. THE CyberRisk application SHALL protect the Users Management page, risk deletion controls, risk acceptance/revocation controls, and risk appetite configuration so that only Admin users can access or interact with them.
5. WHEN a user is not authenticated and navigates to any protected route, THE CyberRisk application SHALL redirect to the Login page.

---

### Requirement 6: Shared Sidebar Navigation

**User Story:** As a user, I want a sidebar that shows only the navigation items relevant to my role, so that I am not confused by features I cannot use.

#### Acceptance Criteria

1. THE CyberRisk application SHALL render a single shared Sidebar component that conditionally shows or hides navigation groups based on the current user's role.
2. THE Sidebar SHALL organize Admin navigation into the following groups in order: HOME, ASSESS, TREAT, DECIDE, ADMINISTRATION, HELP.
3. THE Sidebar SHALL organize Analyst navigation into the same groups as Admin except ADMINISTRATION, which SHALL be hidden for Analyst users.
4. WHEN a navigation item corresponds to the current route, THE Sidebar SHALL apply the `.neu-inset` class to that item to indicate the active state.
5. WHEN a user hovers over a navigation item, THE Sidebar SHALL apply the `.neu-raised` class to that item.
6. THE Sidebar SHALL display the current user's name, role badge, and a Sign Out button at the bottom of the sidebar panel.
7. WHEN the viewport width is below the mobile breakpoint, THE Sidebar SHALL collapse into a toggle menu.
8. THE Sidebar SHALL render navigation groups using the `<SidebarSection>` component with an uppercase section title.

---

### Requirement 7: Reusable UI Component Library

**User Story:** As a developer, I want a library of reusable components, so that every page is built from consistent, well-tested building blocks.

#### Acceptance Criteria

1. THE CyberRisk application SHALL provide a `<Button>` component supporting at least `primary`, `secondary`, and `ghost` variants, plus a `loading` boolean prop that shows a spinner and disables the button.
2. THE CyberRisk application SHALL provide an `<Input>` component with label, placeholder, error message, and disabled state props.
3. THE CyberRisk application SHALL provide a `<Select>` component with label, options array, error message, and disabled state props.
4. THE CyberRisk application SHALL provide a `<Badge>` component accepting a `variant` prop with at least `low`, `medium`, `high`, `critical`, `admin`, and `analyst` values, applying the corresponding risk color tokens.
5. THE CyberRisk application SHALL provide a `<Card>` component that wraps its children in a surface with `.neu-raised` styling.
6. THE CyberRisk application SHALL provide a `<StatCard>` component that displays a label and icon on the left and a numeric value on the right.
7. THE CyberRisk application SHALL provide a `<Modal>` component with an overlay backdrop, a title, a close button, and a scrollable content area.
8. THE CyberRisk application SHALL provide a `<DataTable>` component that accepts a columns definition and a rows array and renders a center-aligned table.
9. THE CyberRisk application SHALL provide a `<Pagination>` component that renders a rows-per-page selector (options: 5, 10, 20), a range indicator (e.g. "1–10 of 42"), and Previous/Next buttons in the bottom-right corner of the table.
10. THE CyberRisk application SHALL provide an `<EmptyState>` component that renders a centered icon, heading, and description when a table or list has no data.
11. WHEN a `<DataTable>` is in a loading state, THE DataTable SHALL display a skeleton loader in place of the table rows.
12. WHEN a `<DataTable>` encounters a data error, THE DataTable SHALL display the `<EmptyState>` component with an error message.

---

### Requirement 8: Admin Dashboard

**User Story:** As an Admin, I want a dashboard that gives me an at-a-glance overview of the organization's risk posture, so that I can prioritize decisions quickly.

#### Acceptance Criteria

1. THE Admin Dashboard SHALL display four `<StatCard>` components showing: total risks, open mitigations, accepted risks, and critical risks.
2. THE Admin Dashboard SHALL display a doughnut chart visualizing the distribution of risks across Low, Medium, High, and Critical severity levels.
3. THE Admin Dashboard SHALL display a bar chart showing the count of risks per asset or category.
4. THE Admin Dashboard SHALL display a "Top Risks" panel listing the five highest-scored risks with their severity badge and score.
5. THE Admin Dashboard SHALL display an "Accepted Risks" panel listing risks whose status is Accepted.
6. THE Admin Dashboard SHALL display a recent activity list showing the last ten mock audit-log entries.

---

### Requirement 9: Analyst Dashboard

**User Story:** As an Analyst, I want a simplified dashboard showing my workload and overall risk status, so that I can focus on the tasks assigned to me.

#### Acceptance Criteria

1. THE Analyst Dashboard SHALL display three `<StatCard>` components showing: total risks, open mitigations, and risks pending review.
2. THE Analyst Dashboard SHALL display a doughnut chart visualizing the distribution of risks across severity levels.
3. THE Analyst Dashboard SHALL display a "Next Actions" list showing the five most urgent open mitigation tasks.

---

### Requirement 10: System Scanner

**User Story:** As an Analyst, I want to scan a target system by URL so that I can discover potential risks and add them to the Risk Register.

#### Acceptance Criteria

1. THE System Scanner page SHALL provide a URL text input, an importance slider or select (values 1–5), a permission acknowledgement checkbox, and a "Scan" button.
2. WHEN the user clicks "Scan" without checking the permission checkbox, THE System Scanner SHALL display an inline validation error and not initiate the scan.
3. WHEN the user initiates a valid scan, THE System Scanner SHALL display a loading indicator and then render a results table of randomized findings drawn from the mock finding pool.
4. THE results table SHALL display columns for Finding Name, Severity, Description, and a checkbox column for selection.
5. WHEN the user selects one or more findings and clicks "Add selected to Risk Register", THE System Scanner SHALL add each selected finding as a new risk entry in the Risk Register data store and display a success confirmation.

---

### Requirement 11: Risk Register

**User Story:** As an Analyst, I want to view, search, filter, add, and (if Admin) delete risks in the Risk Register, so that I can keep the organization's risk inventory accurate.

#### Acceptance Criteria

1. THE Risk Register page SHALL display all risks in a `<DataTable>` with columns for Risk Name, Asset, Likelihood, Impact, Score, Severity, Status, and Actions.
2. THE Risk Register page SHALL provide a text search input that filters the table by Risk Name in real time.
3. THE Risk Register page SHALL provide a Severity filter and a Status filter that narrow the displayed rows.
4. WHEN a user clicks a risk row's details action, THE Risk Register SHALL open a `<Modal>` displaying all fields of the selected risk.
5. THE Risk Register page SHALL provide an "Add Risk" form with fields for Name, Asset, Description, Likelihood (1–5), Impact (1–5), and Category.
6. WHEN a user enters Likelihood and Impact values in the "Add Risk" form, THE Risk Register SHALL compute and display a live risk score preview using the formula `Score = Likelihood × Impact`.
7. WHEN a user submits the "Add Risk" form with all required fields completed, THE Risk Register SHALL add the new risk to the data store and refresh the table.
8. WHERE the current user role is Admin, THE Risk Register SHALL display a delete action on each row that removes the risk from the data store after confirmation.

---

### Requirement 12: Mitigations

**User Story:** As an Analyst, I want to view recommended fixes and track their implementation, so that I can systematically reduce the organization's risk exposure.

#### Acceptance Criteria

1. THE Mitigations page SHALL display a "Recommended Fixes" table listing available mitigations ranked by controls gain, with a "+" action to add a mitigation to the plan.
2. THE Mitigations page SHALL display a "Mitigation Plan" table listing mitigations that have been added to the plan, with columns for Name, Status, Due Date, and Controls Gain.
3. WHEN a user clicks "+" on a recommended fix, THE Mitigations page SHALL add that mitigation to the Mitigation Plan table and remove it from the Recommended Fixes table.
4. THE Mitigation Plan table SHALL allow the user to update the Status and Due Date of each plan entry inline or via a modal.

---

### Requirement 13: Residual Risk and Acceptance

**User Story:** As an Admin, I want to configure risk appetite and accept or revoke residual risks, so that the organization's risk tolerance is formally documented.

#### Acceptance Criteria

1. WHERE the current user role is Admin, THE Residual Risk page SHALL display a risk appetite configuration control that persists the selected threshold to the mock data store.
2. THE Residual Risk page SHALL display a table of all risks with their residual score (post-mitigation), current status, and Accept/Revoke action buttons.
3. WHERE the current user role is Analyst, THE Residual Risk page SHALL display the risks table in read-only mode with no Accept/Revoke controls.
4. WHEN an Admin clicks "Accept" on a risk, THE Residual Risk page SHALL update the risk's status to "Accepted" in the data store and move the risk to the accepted-risks panel.
5. WHEN an Admin clicks "Revoke" on an accepted risk, THE Residual Risk page SHALL revert the risk's status to "Open" in the data store and move the risk back to the main table.

---

### Requirement 14: User Management (Admin Only)

**User Story:** As an Admin, I want to manage user accounts so that I can control who has access to CyberRisk and at what privilege level.

#### Acceptance Criteria

1. THE Users page SHALL be accessible only to Admin users; Analyst users SHALL see the "No Access" page when navigating to the Users route.
2. THE Users page SHALL display all mock user accounts in a `<DataTable>` with columns for Name, Email, Role, Status, and Actions.
3. THE Users page SHALL provide an "Add User" form or modal with fields for Name, Email, Role (Admin or Analyst), and Password.
4. WHEN an Admin submits the "Add User" form with all required fields, THE Users page SHALL add the new user to the mock data store and refresh the table.
5. WHEN an Admin selects a new role from the role dropdown on a user row, THE Users page SHALL update that user's role in the data store immediately.
6. WHEN an Admin clicks "Deactivate" on an active user row, THE Users page SHALL set that user's status to "Inactive" in the data store and reflect the change in the table.

---

### Requirement 15: How It Works Page

**User Story:** As a new user, I want a step-by-step guide explaining the CyberRisk workflow, so that I can understand how to use the application effectively.

#### Acceptance Criteria

1. THE How It Works page SHALL be accessible to both Admin and Analyst roles.
2. THE How It Works page SHALL display a step-by-step guide covering at least the following stages: Scan, Register Risk, Plan Mitigations, Review Residual Risk, and Accept/Report.
3. THE How It Works page SHALL present each step with a numbered indicator, a title, and a description.

---

### Requirement 16: Code Organization

**User Story:** As a developer, I want a well-defined directory structure, so that I can find and maintain any part of the codebase efficiently.

#### Acceptance Criteria

1. THE CyberRisk application SHALL organize page files under `app/`, with admin pages under `app/(admin)/admin/` and analyst pages under `app/(analyst)/analyst/`.
2. THE CyberRisk application SHALL place all reusable UI primitives under `components/ui/`.
3. THE CyberRisk application SHALL place layout components (Sidebar, AdminLayout, AnalystLayout) under `components/layout/`.
4. THE CyberRisk application SHALL place Chart.js wrapper components under `components/charts/`.
5. THE CyberRisk application SHALL place multi-field form components under `components/forms/`.
6. THE CyberRisk application SHALL place complex table components under `components/tables/`.
7. THE CyberRisk application SHALL keep `lib/api.ts`, `lib/auth.ts`, `lib/types.ts`, `lib/utils.ts`, and `lib/mock.ts` as the sole files in the `lib/` directory.
