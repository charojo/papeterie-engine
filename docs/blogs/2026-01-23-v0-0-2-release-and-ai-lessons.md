# Papeterie v0.0.2: Scaling with Agentic AI and the Battle Against Hallucinations

*Release Notes from the Frontier of this hacker's Human-Agent Collaboration.*

---

## The v0.0.2 Milestone: Beyond the Toy Engine

The release of **Papeterie v0.0.2** marks a pivotal shift in how the project builds. It’s no longer just a "toy theatre" engine update; it is the hardening of a professional-grade **Agent Development Environment (ADE)**. 

What began as internal tooling has been broken out into a dedicated git submodule, designed to be shared across projects. This version delivers a massive overhaul of the Theatre interaction model, a robust world-space coordinate system, and a formalized traceability matrix that syncs code to requirements with surgical precision.

### Snapshot: The v0.0.2 Vital Signs

| Metric | Latest v0.0.2 | Growth (since v0.0.1) |
| :--- | :--- | :--- |
| **Total Codebase** | 35,847 LOC | +26,270 LOC |
| **Execution Coverage** | 71.0% | New Metric |
| **Test Density** | 26.2% | +15% |
| **Implemented Requirements** | 22 / 41 | +12 |
| **Resolved Issues** | 9 / 19 | +6 |

![Codebase Growth](../history_assets/loc_history.svg)
*Fig 1: The explosive growth of the Papeterie engine over the last 30 days.*

---

## The Antigravity Partnership: Command & Control

While I steered the ship, **Antigravity** (the agent) was the powerhouse behind the implementation. The core of this collaboration is now in a shareable submodule that packages our QA and architectural workflows into a set of simple, executable **Slash-Commands (/)** within the environment. This will evolve and grow as we continue to refine our workflows across other opensource projects.

By standardizing these workflows, we removed the cognitive load of remembering shell syntax and manual verification steps. This allowed me to focus entirely on the *intent* of the work while the agent handled the *mechanics* of execution and reporting.

### ADE Capability Matrix
These workflows are the backbone of our "Validation-First" development model:

| Command | Purpose | Capability |
| :--- | :--- | :--- |
| `/validate-ade` | Full Project Validation | Runs exhaustive QA, unit tests, and E2E smoke tests. |
| `/architecture-ade` | Architectural Review | Guides big feature implementations and design consistency. |
| `/project-history-ade` | Metrics & Traceability | Regenerates history reports, tracking LOC and debt. |
| `/requirements-management-ade`| Traceability Sync | Synchronizes code state with `REQUIREMENTS.md`. |
| `/design-planning-ade` | UI/UX Planning | Standardizes the design-to-execution handover loop. |
| `/safe-css-ade` | Style Validation | Ensures CSS compliance and design system integrity. |
| `/ux-review-ade` | Accessibility Check | Performs automated UX and a11y reviews. |
| `/workday-ade` | Turbo Session | Orchestrates a series of design and validation tasks. |

---

## Part 1: Test Density as a Guardrail for Hallucinations

The most significant technical lesson of this cycle was the relationship between **Test Density** and **AI Hallucinations**. 

As we crossed the **10k LOC** threshold, the "quality challenge" emerged. When I asked the agent to perform complex refactors—like migrating the entire sprite property system—it would occasionally "drop" features or "hallucinate" implementations that drifted from our Pydantic schemas.

I realized that to move fast with an agent, I had to **over-invest in validation**. By driving **Test Density** (the ratio of test LOC to source LOC) up to **26.2%**, we created guardrails so strict the agent *couldn't* fail silently.

### The "Fast-Track" Validation Loop
We implemented a tiered validation system that checks only the changeset's impact. This reduced token counts during development and ensured the agent stayed focused on the task at hand. If a feature was dropped, the regression suite caught it in seconds, not minutes.

![Test Growth](../history_assets/test_loc_history.svg)
*Fig 2: Parallel growth of tests alongside features is the only way to maintain agentic sanity.*

---

## Part 2: The UI/UX Foundation—Refactoring for Scale

Scaling a web application while maintaining visual consistency is a unique challenge in agentic development. In v0.0.2, we didn't just add styles; we refactored the entire foundation.

### E2E & Visual Regression: The Playwright Shield
To protect the "feel" of the theatre, we implemented a Playwright-based E2E smoke test suite.
- **Visual Regression**: Automated snapshots ensure that UI changes in one area (like the sidebar) don't cause regressions in another (like the canvas overlays).
- **Stability Checks**: Tests like `stability_login_sailboat.spec.js` now verify that the engine remains responsive under varied load conditions.

### CSS Refactor & Design Systems
We moved away from ad-hoc styling towards a formalized design system enforced by our `/safe-css-ade` workflow.
- **Standardized Tokens**: Every color and spacing value is now rooted in a CSS variable system (`--color-bg-accent`, etc.).
- **Global Compliance**: The slash-command automatically reviews CSS compliance before any merge, ensuring the agent uses our predefined styling tokens instead of inventing its own.

### Modular Hook Architecture
One of our biggest architectural wins was breaking down massive "Controller" components into focused, modular hooks.
- **`useTransformEditor`**: Encapsulates all logic for sprite position, scale, and rotation.
- **`useLayerOperations`**: Handles the complexity of z-index and layer lifecycle events.
- **`useAssetController`**: Manages the loading and caching of sprite textures.
This shift drastically reduced the "surface area" of bugs, allowing Antigravity to work on isolated logic blocks with 100% focus.

---

## Part 3: Engineering Wins—World Space & Schema v1.1.0

### The World-vs-Layer Turning Point
One of the hardest bugs in v0.0.1 was the "Interaction Jump"—sprites would leap vertically when dragged. The fix required a fundamental rethink of our coordinate system. We formalized a **World-vs-Layer** transform pipeline, detailed in our new `camera_and_coordinates.md` design doc. By implementing time-aware offset management in `InteractionManager.js`, we achieved buttery-smooth dragging even across different zoom and scroll levels.

### Schema v1.1.0: Behavior-Only Identity
We officially moved away from "ad-hoc" sprite properties. In v0.0.2, every transformation—position, rotation, scale—is stored within a **Behavior model**. 
- **The Source of Truth**: No more conflicting root-level properties.
- **Migration Suite**: We built a custom Python suite (`migrate_to_behavior_only.py`) to seamlessly upgrade existing scene data to the new behavior-only model.

### Visual & UX Overhaul: The Premium Aesthetic
The UI received a "premium" treatment to match its architectural hardening.
- **Redesigned Selection Dialogs**: Improved `SpriteSelectionDialog` and `SpriteSelectionGrid` with better filtering and detailed metadata visibility.
- **Theatre Stage Feedback**: High-contrast selection handles and real-time transform logging make the stage feel like a professional creative suite.

![Sprite Interaction Fix](../history_assets/verify_sprite_fix_v2.webp)
*Fig 3: Automated test verification of the stable dragging and release at both time 0 and during keyframed animation.*

### Backend Runtime Hardening
Architecture is nothing without enforcement. We integrated strict schema validation in the FastAPI backend middleware, ensuring that the **v1.1.0 Behavior Model** is respected at every endpoint. This runtime hardening is our second line of defense after our test suite.

---

## Part 4: The Human as the "Manager of Focus"

While the agent (Antigravity) performed the heavy lifting—squashing commits, reordering reports, and implementing interaction fixes—my role evolved. I am no longer just a coder; I am the **Lead Architect** and **Manager of Focus**.

I spent my time on:
- **Contextual Debugging**: Distinguishing between environmental quirks (like WSLg input lag) and genuine logic errors.
- **Architectural Steering**: Ensuring the command pattern remained pure as we added debounced persistent saves.
- **Focus Management**: Preventing "feature creep" when a surgical fix was the actual requirement.

### The Antigravity Partnership
While I steered the ship, **Antigravity** (the agent) was the powerhouse behind the implementation. One of the most significant UX wins for the developer was the standardization of **Slash-Command Workflows**. By making our complex QA and architectural processes accessible via simple `/` commands in the environment (e.g., `/validate-ade`, `/architecture-ade`), we removed the cognitive load of remembering shell syntax. This allowed me to focus entirely on the *intent* of the work while the agent handled the *mechanics* of execution and verification.

### The Efficiency of "Casual Prototyping"
Perhaps the most surprising part of the v0.0.2 journey is that it took place in **4 to 12-hour weekend sessions**. The efficiency of the agentic workflow allowed for deep architectural work without the usual "onboarding cost" of re-entering a complex codebase.

### The "Review-to-Release" Workflow
Even the most advanced logic needs a human eye. We introduced a **Sprite Review Workflow**—a multi-step verification process for new assets. This ensures metadata and initial transforms are correctly synchronized before a sprite ever enters a production scene.

### Verified by Design
Our release isn't just "passing tests"; it's verified. We recorded and analyzed dozens of manual QA sessions, specifically targeting edge cases in the **Theatre Stage** selection handles and coordinate alignment across extreme zoom levels.

## Conclusion: Hardening for the Next Level

v0.0.2 is our most stable version yet, but we aren't at "Prime Time." We still have architectural debt to pay down and higher coverage targets to hit. But the trend is clear: we are building faster, safer, and with more transparency than ever before.

---

*Published: January 23, 2026*
