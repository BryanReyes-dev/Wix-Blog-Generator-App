# Tasks: 002-ui-cleanup-redesign

## Phase 1: Read-Only Audit
- [x] T001 Inspect all React components, Astro pages, Wix registrations, imports, CSS modules, hooks, types, tests, and package.json deps. Output a classification table (Active, Shared, Dev-only, Duplicate, Unused) before any deletions.

## Phase 2: Dev Preview & Canonical Consolidation
- [x] T002 Configure local dev preview/mocks to mount canonical widget at src/extensions/site/widgets/member-login/ without real Wix auth/API calls.
- [x] T003 Migrate needed preview/test coverage from legacy workflow to canonical widget.
- [x] T004 Remove confirmed duplicate/unused files under src/components/blog/ and src/components/dev/, plus dead CSS, hooks, types, and unused deps. Keep Wix Admin Dashboard on Wix Design System.

## Phase 3: shadcn/ui & Mobile-First Fix
- [x] T005 Fix viewport meta, fixed-width overflow causes, and enforce 16px (text-base) minimum font size on mobile inputs for 300px-1280px responsiveness.
- [x] T006 Consolidate only needed shadcn/ui primitives with cva variants inside the CSS-isolated member widget foundation.

## Phase 4: Editorial State & Workspace Redesign
- [x] T007 Evaluate and refactor ArticleDocument/block/appearance updates to a single immutable source of truth (useReducer) without changing ArticleDocument contracts.
- [x] T008 Audit and streamline useArticlePreferences, useVisualReferences, and useAdminDashboard where justified.
- [x] T009 Rebuild EditorBlock, ResearchLinkCard, MediaReferenceCard, and ArticleBriefForm on shadcn/ui with responsive breakpoints (300px-1280px).

## Phase 5: Verification & Docs
- [x] T010 Run tsc --noEmit, project build, and relevant automated tests.
- [x] T011 Update agents-files/ARCHITECTURE.md, agents-files/CONTEXT.md, and AGENTS.md.
