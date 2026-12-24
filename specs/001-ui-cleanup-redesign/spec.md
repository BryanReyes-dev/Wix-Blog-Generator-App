# Specification: UI Cleanup & Responsive Redesign (ui-cleanup-redesign)

## 1. Project Overview
This feature aims to overhaul the Wix Blog Generator's user interface to ensure a consistent, high-quality experience across all devices. It focuses on transitioning the application to a mobile-first architecture, consolidating redundant UI components, and unifying state management using `useReducer`.

## 2. User Scenarios
### Scenario 1: Mobile Blog Generation
- **User:** A content creator on a smartphone.
- **Action:** Opens the app, selects a blog niche, and inputs title/content.
- **Requirement:** The interface must be fully functional on screens as narrow as 300px. Buttons must be touch-friendly (min 44px height), and the input fields must stack vertically without horizontal scrolling.

### Scenario 2: Desktop Content Review
- **User:** A marketing manager on a 1080p monitor.
- **Action:** Reviews generated blog posts and adjusts metadata.
- **Requirement:** The layout should utilize the available width (up to 1280px) to show a side-by-side preview of the blog post and the editor, rather than a single-column stack.

## 3. Functional Requirements
### 3.1 Responsive Fixes
- **Breakpoint Management:** Implement a fluid grid system using Tailwind CSS.
- **Navigation:** Replace the current navigation with a responsive drawer for mobile and a top/side bar for desktop.
- **Form Layouts:** Ensure all form labels and inputs are correctly aligned and legible on small screens.

### 3.2 Component Consolidation
- **Button Primitives:** Audit all buttons and replace custom implementations with a single `Button` component from `shadcn/ui`.
- **Input Fields:** Standardize all text inputs, selects, and textareas into a unified `Input` component.
- **Modals/Dialogs:** Consolidate multiple custom modal implementations into the `shadcn/ui` Dialog component.

### 3.3 State Management (Architectural Consolidation)
- **Single Source of Truth:** Transition the current fragmented `useState` calls for the blog generation flow into a single `useReducer` hook.
- **Action Types:** Define clear actions for `SET_CONTENT`, `UPDATE_METADATA`, `TOGGLE_PREVIEW`, and `SUBMIT_BLOG`.
- **Persistence:** Ensure the reducer state correctly syncs with local storage or the Wix backend.

## 4. Technical Constraints & Standards
- **Mobile-First Design:** All styles must be designed for 300px first, then scaled up to 1280px.
- **UI Library:** Exclusively use `@wix/design-system` or `shadcn/ui` primitives where applicable.
- **Styling:** Use Tailwind CSS for all layout and spacing.
- **State Handling:** No "prop drilling" for deeply nested components; use the `useReducer` context or state lifting.

## 5. Success Criteria
- [ ] **Accessibility:** The application passes WCAG 2.1 AA standards (tested via automated tools and manual check).
- [ ] **Responsiveness:** Zero horizontal scrolling on devices with a width of 320px to 1280px.
- [ ] **Code Quality:** Zero `console.warn` or `console.error` regarding missing state values.
- [ ] **Performance:** Layout Shift (CLS) score below 0.1 during the generation process.
- [ ] **UI Consistency:** 100% of interactive elements use the consolidated `shadcn/ui` components.
