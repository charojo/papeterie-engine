---
description: Review CSS compliance and design system usage before merging
---

---

This workflow validates that CSS follows the design system conventions for the **papeterie-engine**. Run this check before merging UI changes to ensure the refactored, modular architecture remains manageable and free of "style-leak".

## 1. Zero-Tolerance for Hardcoded Colors

All colors must use `var(--color-*)` CSS variables defined in `index.css`. Hardcoded hex, RGB, or RGBA values are strictly prohibited within React components to ensure theme consistency across the digital toy theater.

```bash
# Find hardcoded rgba() values in component files
grep -r "rgba(" src/web/src/components/*.jsx --include="*.jsx" | grep -v node_modules

# Find hardcoded hex colors (excluding CSS files)
grep -rE "#[0-9a-fA-F]{3,6}" src/web/src/components/*.jsx --include="*.jsx" | grep -v node_modules

```

**Expected**: Zero results. All color applications must reference design tokens.

## 2. Audit Inline Style Usage (The Atomic Rule)

To maintain the "Atomic" component structure and prevent the 2,000-line monolith pattern from returning, components must not exceed 15 inline style properties.

```bash
# Count style={{ occurrences per file
for f in src/web/src/components/*.jsx; do
  count=$(grep -c "style={{" "$f" 2>/dev/null || echo 0)
  if [ "$count" -gt 15 ]; then
    echo "⚠️  $f has $count inline styles (Refactor to Tailwind or index.css required)"
  fi
done

```

**Threshold**: Components with >15 inline styles must be refactored into CSS classes or Tailwind utility compositions.

## 3. Schema-Driven UI Validation

Verify that the `PropertyInspector` and other schema-driven views (defined via YAML) correctly inherit design tokens rather than applying bespoke styles.

* Check that dynamic fields generated for **characters**, **scenery**, and **props** use `--color-bg-surface`.
* Ensure that property sliders and inputs do not use hardcoded pixel widths that break the responsive "Toy Theater" layout.

## 4. Validate btn-icon Consistency

Check that `.btn-icon` buttons do not override core behavior, which would break standardized hover and active states.

```bash
# Find btn-icon buttons with inline background/color overrides
grep -A5 'className="btn-icon"' src/web/src/components/*.jsx | grep -E "(background|color):"

```

**Expected**: `.btn-icon` should have no inline `background:` or `color:` overrides.

## 5. Automated Compliance Scripts

Run the following tools to verify programmatic adherence to the design system:

```bash
# Verify general CSS compliance
./scripts/check_css_compliance.py

# Verify WCAG AA contrast ratios (4.5:1)
./scripts/check_contrast.py

```

## 6. Design Token Cross-Reference

Verify new components use the established tokens from `index.css`:

| Token Category | Variables |
| --- | --- |
| **Backgrounds** | `--color-bg-base`, `--color-bg-surface`, `--color-bg-elevated`, `--color-bg-surface-glass` |
| **Text** | `--color-text-main`, `--color-text-muted`, `--color-text-subtle` |
| **Borders** | `--color-border`, `--color-border-muted` |
| **Accent** | `--color-primary`, `--color-primary-glow` |
| **Status** | `--color-danger`, `--color-danger-muted`, `--color-success` |

## 7. Summary Report

After completing the checks, produce a brief summary for the PR:

* [ ] **Zero Hardcoded Colors**: No hex or rgba() found in JSX.
* [ ] **Atomic Styles**: Inline style count is <15 per component.
* [ ] **Schema Compliance**: `PropertyInspector` uses standard design tokens.
* [ ] **Interactive States**: `btn-icon` hover and active effects are preserved.
* [ ] **A11y Standards**: Contrast checks pass for all new UI elements.

---

Would you like me to now provide the full, non-truncated content for your **ux-review.md** file as well?