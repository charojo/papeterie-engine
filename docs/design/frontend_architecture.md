# Frontend Architecture Standard

This document outlines the **MANDATORY** standard for the frontend architecture. All new development and refactoring must adhere to these rules.

## 1. Core Principles

1.  **Single Source of Truth**: All UI development must strictly follow the [`UI Design Guide`](../ui-design-guide.md).
2.  **Feature-Based Architecture**: Code is organized by **Feature**, not by technical type.
2.  **Strict Separation of Concerns**:
    *   **UI Components** (`src/components/ui`): Dumb, generic, presentational. No business logic.
    *   **Feature Components** (`src/features/<feature>/components`): specialized UI for a specific feature.
    *   **Business Logic**: Extracted into Custom Hooks (`src/features/<feature>/hooks`) or State Managers.
3.  **No "God Components"**: Any component exceeding **200 lines of code** must be split.
4.  **Zero "Div Soup"**: Use semantic components (`<Stack>`, `<Card>`, `<Grid>`) instead of raw `div` tags with inconsistent classes.

## 2. Directory Structure

The structure is **strictly enforced**.

```text
src/web/src/
├── app/                  # Application Entry & Providers ONLY
│   ├── App.jsx           # Root layout with Providers
│   ├── router.jsx        # React Router definition
│   └── main.jsx          # Entry point
├── components/           # SHARED DESIGN SYSTEM ONLY
│   ├── ui/               # Generic Atoms (Button, Input, Card, Modal)
│   └── layout/           # Shared Layouts (Sidebar, TopBar)
├── features/             # BUSINESS LOGIC MODULES
│   ├── auth/             # Login, Profile
│   ├── library/          # Scene/Sprite Selection
│   ├── editor/           # The Core "Theatre" Editor
│   │   ├── components/   # Editor-specific UI (Timeline, Stage)
│   │   └── hooks/        # Editor logic (useHistory, useSelection)
│   └── settings/         # Config screens
└── hooks/                # Global/Generic Hooks (useKeyPress, useWindowSize)
```

**⛔ FORBIDDEN**:
*   Adding new files directly to `src/components/`. All shared components go in `src/components/ui` or `src/components/layout`.
*   Placing feature-specific components in `src/components`. If it belongs to the Editor, put it in `src/features/editor/components`.

## 3. Strict Coding Rules

### 3.1 Styling & Theming
*   **Mandatory Framework**: **Tailwind CSS**. All new styling must use Tailwind utility classes.
    *   **Syntax**: Use `@import "tailwindcss";` for v4 compatibility. 
    *   **Forbidden**: Do NOT use `@tailwind base/components/utilities` directives.
*   **Component Primitives**: Do not use HTML tags directly for UI elements.
    *   ❌ `<button className="btn btn-primary">`
    *   ✅ `<Button variant="primary">`
    *   ❌ `<div className="card">`
    *   ✅ `<Card>`
*   **CSS Variables**: Use standard Tailwind color tokens (e.g., `bg-primary`, `text-muted`) which map to our themes.
*   **BANNED**:
    *   Legacy Classes: `.btn`, `.card`, `.input` (in process of removal).
    *   Inline Styles: `style={{}}` is forbidden for static styles.
    *   Custom CSS: Do not add new CSS files. Use `className` with Tailwind.

### 3.2 HTML & Accessibility
*   **No `div` Buttons**: `onClick` on a `div` is BANNED. Use `<button type="button">`.
*   **Labels**: All form inputs MUST have an `aria-label` or a visible `<label>`.

### 3.3 Component Structure
### 3.4 Design Implementation Standard (From UI Design Guide)
*   **Single Source of Truth**: `src/web/src/ui/`.
*   **BANNED Patterns**:
    *   No Hex Codes (e.g., `#ffffff`). Use `bg-surface`.
    *   No Raw HTML Inputs (e.g., `<input>`). Use `<Input>` or `<FormRow>`.
    *   No "Div Soup" Buttons. Use `<Button>`.
    *   No Page-Specific CSS Files.
    *   No `style={{}}` (except for dynamic coordinates).
*   **Standard Component Set**:
    *   Actions: `Button`, `IconButton`
    *   Forms: `Input`, `Select`, `Textarea`, `FormRow`
    *   Layout: `Stack`, `Grid`, `Card`, `Section`, `Page`
    *   Feedback: `Dialog`, `Toast`, `Spinner`

## 4. Refactoring Guide

When encountering a legacy "God Component" (like `TheatreStage.jsx` or `App.jsx`):

1.  **Identify the Feature**: Who owns this? (e.g., `editor`).
2.  **Create the Directory**: Ensure `src/features/editor` exists.
3.  **Analyze & Split**:
    *   "Dumb UI" -> `src/components/ui` or `src/features/editor/components`.
    *   "Logic" -> `src/features/editor/hooks`.
4.  **Move & Rename**: Move component and update imports.
5.  **KILL THE CSS**:
    *   Check for `Component.css`.
    *   Migrate valid styles to Tailwind classes on the JSX.
    *   **DELETE** `Component.css`.

## 5. Roadmap to "Thin CSS" (Goal: < 300 LOC)

Current State: ~1,900 LOC. Target: < 300 LOC.

### Phase 1: The Great Utility Purge (Completed)
*   Migration to Tailwind v4.
*   Removal of `layout_manual.css` and redundant utility classes.

### Phase 2: React Component Standardization (Current)
*   **Goal**: Replace CSS component classes with React Components.
*   **Strategy**:
    *   `.btn` / `.btn-primary` -> `<Button variant="primary">`.
    *   `.input` -> `<Input>`.
    *   `.modal-*` -> `<Dialog>`.
    *   `.card` -> `<Card>`.

### Phase 3: Theme Configuration Migration
*   **Goal**: Move all CSS variables to `tailwind.config.js`.
*   **Strategy**:
    *   Extract `:root` variables from `index.css`.
    *   Define them as a standard Tailwind Theme extension.
    *   Delete the `:root` block from `index.css`.

### Phase 4: The Final Shrink
*   `index.css` should only contain:
    *   Tailwind import.
    *   Font import.
    *   Minimal global reset (if not covered by Preflight).
    *   Scrollbar styling (until moved to a plugin).

## 5. State Management Standard

*   **Local UI State**: `useState` (e.g., is dropdown open?).
*   **Feature State**: Custom Hook or Context (e.g., current selection in Editor).
*   **Global Server State**: `TanStack Query` (React Query) (e.g., list of scenes).
*   **Global App State**: `Zustand` (e.g., user preferences, theme).

## 6. Traceability

*   **REQ-043**: De-Monolith index.js (App.jsx).
*   **CSS-005**: Utility Framework Transition.
