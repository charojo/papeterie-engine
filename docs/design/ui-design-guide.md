# UI Design Guide (Tailwind + UI Primitives)

**Status:** Active
**Audience:** All contributors
**Goal:** Consistent look/feel and faster development by enforcing a reusable UI system.
**Enforcement:** See [`frontend_architecture.md`](frontend_architecture.md) for mandatory coding rules.

---

## 1. Core Principles

### 1.1 Single Source of Truth

* **Visual styling** is controlled by **Tailwind tokens + UI components**.
* **No new custom CSS** should be introduced unless explicitly approved.

### 1.2 Build UI by Composition

Product pages should mostly compose reusable components:

* `Page`, `Section`
* `Card`
* `Button`
* `Input`, `Select`, `Textarea`
* `FormRow` / `Field`
* `Table`
* `Dialog` / `Dropdown` (Radix-backed if used)

**Avoid** building pages out of raw `<div>` + long Tailwind strings.

### 1.3 Reuse Over Reinvention

If you need a pattern that already exists:

* Use it.
* Do not create a near-duplicate version.

If a pattern appears **twice**, it becomes a **component**.

### 1.4 Delete Legacy CSS as We Migrate

We migrate page-by-page.
For every migrated screen, we should delete the corresponding legacy CSS rules.

---

## 2. File and Folder Conventions

### 2.1 UI Library Location

All UI components live in:

```
src/web/src/ui/
```

Internal structure:

```
src/web/src/ui/
  core/
    cn.js
  layout/
    Page.jsx
    Section.jsx
    Card.jsx
    Stack.jsx
    Inline.jsx
  forms/
    Input.jsx
    Textarea.jsx
    Select.jsx
    FormRow.jsx
  feedback/
    Alert.jsx
    Toast.jsx
    EmptyState.jsx
  navigation/
    Tabs.jsx
    Breadcrumbs.jsx
  overlays/
    Dialog.jsx
    DropdownMenu.jsx
  typography/
    Text.jsx
    Heading.jsx
```

### 2.3 Component Architecture

The following diagram illustrates the core component hierarchy of the Papeterie Engine.

![UI Architecture](../assets/diagrams/ui_architecture.svg)
*[Source: ui_architecture.dot](../assets/diagrams/ui_architecture.dot)*

### 2.2 Product Code Rule

Inside product pages (e.g., `src/features/*`), do **not**:

* create new form controls directly (`<input>`, `<button>`)
* add one-off spacing/typography patterns
* paste large Tailwind blocks

Instead:

* use the `src/web/src/ui/` library

---

## 3. Tailwind Standards

### 3.1 Tokens, Not Magic Values

Prefer **semantic tokens** (defined in Tailwind theme) rather than raw values.

✅ Good:

* `bg-surface text-foreground border-border`
* `rounded-md shadow-sm`
* `text-muted`

❌ Avoid:

* `bg-[#ffffff]`
* `text-[#111827]`
* `rounded-[7px]`
* `px-[13px]`

### 3.2 Token Naming

We use semantic intent names:

* `background` (app background)
* `surface` (cards/panels)
* `foreground` (primary text)
* `muted` (secondary text)
* `border`
* `primary`
* `danger`
* `success`
* `warning`

### 3.3 Tailwind Class Length Limit

If `className` becomes “long enough to wrap multiple lines,” that element likely needs to be:

* a component
* a variant
* a layout helper (`Stack`, `Inline`)

---

## 4. Typography Rules

### 4.1 Type Scale

Use a limited scale:

* Headings: `text-xl`, `text-2xl`, `text-3xl`
* Body: `text-sm`, `text-base`
* Labels/meta: `text-xs`, `text-sm`

### 4.2 Text Color Usage

* Main content: `text-foreground`
* Secondary info: `text-muted`
* Error text: `text-danger`
* Links: `text-primary` + underline on hover

### 4.3 Line Length

For content-heavy pages, use a readable max width:

* target: `max-w-3xl` (or equivalent system default)

---

## 5. Spacing and Layout Rules

### 5.1 Spacing System

We standardize on an 8px rhythm (Tailwind default maps well):

Common spacing:

* `gap-2`, `gap-4`, `gap-6`
* `p-4`, `p-6`
* `mt-2`, `mt-4`, `mt-6`

### 5.2 Page Layout

All pages should use:

* `Page` wrapper
* sections with consistent internal padding
* consistent header area for title and actions

### 5.3 Layout Primitives

Use primitives instead of manual flex layouts:

* `Stack` (vertical spacing)
* `Inline` (horizontal spacing)
* `Section` (title + actions + body)
* `Card` (surface + border + padding)

### 5.4 Layout Safety (Interactive Areas)

Interactive elements must be "safe" to use:

* **On-Screen**: Actions must never be pushed off-screen by content expansion. Use sticky headers/footers where appropriate.
* **Separation**: Critical actions (e.g., Search vs Cancel) must be separated by at least `8px` (gap-2).
* **Viewport**: No critical interactive element should be clipped by the viewport edge.

---

## 6. Forms: One Consistent Pattern

### 6.1 All Inputs Must Look the Same

Do not style inputs ad-hoc.

Use `FormRow` + `Input`/`Select`/`Textarea`.

### 6.2 FormRow Standard

Each field supports:

* label
* optional description/help
* required marker
* error message
* disabled state

### 6.3 Validation

* Errors display below the input in consistent styling.
* Inputs with errors have consistent border ring.

---

## 7. Buttons and Actions

### 7.1 Button Variants

Buttons must be one of:

* `primary` (main action)
* `secondary` (supporting action)
* `ghost` (minimal)
* `danger` (destructive)

### 7.2 Button Sizes

Standard sizes:

* `sm`
* `md`
* `lg`

### 7.3 Action Placement

* Primary action typically right-aligned in section headers or footers.
* Destructive actions separated visually and require confirmation if meaningful.

---

## 8. Accessibility Requirements (Non-Negotiable)

### 8.1 Keyboard Support

All interactive elements must be keyboard accessible:

* Tab order correct
* Focus visible
* Dialog traps focus

### 8.2 Focus Rings

Focus rings must be consistent:

* use `focus-visible:*` styling only
* never remove focus outline without replacement

### 8.3 Color Contrast

Text must meet reasonable contrast expectations.
Do not encode meaning with color alone.

---

## 9. Radix (Optional but Recommended)

### 9.1 When to Use Radix

Use Radix for any component requiring correct behavior + accessibility:

* Dialog / Modal
* Dropdown menus
* Popovers
* Tabs
* Accordions
* Toasts
* Select/Combobox style controls

### 9.2 Radix Usage Rule

Product code should not import Radix directly.

✅ Allowed:

* `import { Dialog } from "@/ui/overlays/Dialog"`

❌ Avoid:

* `import * as Dialog from "@radix-ui/react-dialog"`

Radix belongs inside `src/web/src/ui/`.

---

## 10. Migration Playbook (CSS → Tailwind)

### 10.1 Do Not Translate CSS 1:1

We do not convert legacy CSS line-by-line into Tailwind utilities.

Instead:

1. Identify repeated patterns
2. Convert them into UI primitives
3. Use the primitives everywhere

### 10.2 Migration Steps

For each screen:

1. Convert layout to `Page + Section + Card + Stack`
2. Replace controls with `FormRow + Input/Button`
3. Remove the related legacy CSS rules
4. Verify visually and functionally

### 10.3 “Stop-the-Bleed” Rules
*   **Target**: `index.css` must remain < 300 LOC (See "Roadmap to Thin CSS" in Architecture).

Immediately disallow:

* new CSS files for page-specific styling
* inline styles (except extremely rare cases)
* arbitrary Tailwind values (`w-[347px]`, `text-[13px]`)

---

## 11. Code Review Checklist (UI)

PRs that touch UI must confirm:

* [ ] Uses existing UI components (or adds a reusable one)
* [ ] No magic numbers or raw hex colors
* [ ] All states exist: loading, disabled, error, empty
* [ ] Keyboard navigation works
* [ ] Focus visible and consistent
* [ ] No new page-specific CSS introduced
* [ ] Legacy CSS deleted where applicable

---

## 12. Reference Patterns

### 12.1 Page Skeleton

```tsx
<Page title="Settings" actions={<Button variant="primary">Save</Button>}>
  <Stack gap="lg">
    <Section title="Profile">
      <Card>
        <Stack gap="md">
          <FormRow label="Email" required>
            <Input placeholder="name@example.com" />
          </FormRow>

          <FormRow label="Display name">
            <Input />
          </FormRow>
        </Stack>
      </Card>
    </Section>
  </Stack>
</Page>
```

### 12.2 Primary vs Secondary Actions

* Use `primary` for the main action.
* Use `secondary` for “Cancel / Back.”
* Use `danger` only for destructive actions.

---

## 13. Decisions and Ownership

### 13.1 Who Can Add New UI Patterns?

New patterns must be:

 reusable
* documented
* added to `src/web/src/ui/`

### 13.2 UI Consistency Owner

At least one owner must review UI changes for:

* consistency
* token usage
* component reuse

---

## 14. Definition of Done (UI)

A UI feature is done when:

* It composes from UI primitives
* It has consistent styling and behavior
* It is accessible
* Legacy CSS for that surface area is removed
