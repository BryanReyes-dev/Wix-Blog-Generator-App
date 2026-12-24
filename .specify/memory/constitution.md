# Wix Blog Generator Constitution

## Core Principles

### I. Strict TypeScript & Contracts
Enforce `strict: true`, `noUncheckedIndexedAccess: true`, and `exactOptionalPropertyTypes: true`. Keep `ArticleDocument` and validation contracts unchanged unless separately approved.

### II. shadcn/ui Foundation & Minimal Primitives
For the site-member workflow, `shadcn/ui` (with `cva` variants and shared design tokens) is the sole reusable primitive layer. Minimize total components—reuse primitives before creating new ones, keep Wix widget CSS isolation intact, and keep the Wix Administrator Dashboard on Wix Design System.

### III. Mobile-First Responsive Design
Ensure clean, responsive layouts from `300px` to `1280px` width with zero horizontal overflow and a `16px` (`text-base`) minimum font size on mobile inputs to prevent browser auto-zoom.

### IV. Deliberate React State Ownership
Maintain a single authoritative source of truth for state—use controlled components, nearest common owner, and `useReducer` for complex document/block transitions. Do not introduce Redux or Zustand. Avoid unnecessary `useEffect` syncs, mutable globals, or direct DOM manipulation.

### V. Repository Hygiene & Single Canonical Workflow
Never maintain two competing implementations of the same workflow. Never delete components based on a superficial text search—verify static/dynamic imports, Wix registrations, Astro routes, tests, and runtime dependencies first.
 
## Additional Constraints
- **UI-Only Scope:** During UI passes, do not modify unrelated backend logic, API calls, or data schemas.
- **Documentation:** Update `AGENTS.md`, `agents-files/ARCHITECTURE.md`, and `agents-files/CONTEXT.md` whenever architecture changes.

## Verification & Quality Gates
- All changes must pass `tsc --noEmit`, the project build, and relevant automated tests.

## Governance
This Constitution supersedes all other practices. Amendments require explicit documented approval and a version bump.

**Version**: 1.0.0 | **Ratified**: 2026-12-17 | **Last Amended**: 2026-12-17