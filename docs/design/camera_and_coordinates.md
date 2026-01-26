# Camera and Coordinate System Design

## Overview
This document outlines the mathematical model and design principles for the specific coordinate systems, camera logic, and sprite transformations used in the Theatre engine.

## Coordinate Systems

### 1. Screen Space (Canvas Coordinates)
-   **Origin:** Top-left of the canvas element `(0, 0)`.
-   **Units:** CSS Pixels.
-   **Axes:** `+X` Right, `+Y` Down.
-   **Usage:** Mouse events, `ctx.draw` calls (after projection).

### 2. World Space
-   **Origin:** The conceptual center of the stage (or top-left relative to scroll?).
    -   *Current Implementation:* World `(0,0)` corresponds to Screen `(0,0)` when Scroll=0, Pan=(0,0), Zoom=1.
-   **Units:** Logical pixels (1:1 with Screen at Zoom=1).
-   **Axes:** `+X` Right, `+Y` Down.
-   **Transform:** `Screen = (World - CameraPan) * CameraZoom + CanvasCenterOffset` (Simplified).

### 3. Layer Local Space (Base)
-   **Origin:** The anchor point of the sprite image (usually center or top-left).
-   **Units:** Unscaled source pixels (unless layer has a base scale).
-   **Base Calculation:** `_getBaseX/Y` determines the starting point based on screen size (e.g., Vertical Center, Horizontal Percent).

## Camera Logic

### Transform
The camera applies a global transformation to the `CanvasRenderingContext2D` before drawing layers.

```javascript
ctx.translate(canvasWidth / 2, canvasHeight / 2); // Center Origin
ctx.scale(zoom, zoom);
ctx.translate(-canvasWidth / 2, -canvasHeight / 2); // Uncenter
ctx.translate(panX, panY); // Apply Pan
```
*(Note: Verification needed on exact order of operations in `Layer.draw` vs `Theatre.render`)*

### Screen-to-World Projection
To map mouse clicks to world coordinates:
`WorldX = (ScreenX - CanvasCenter) / Zoom + CanvasCenter - PanX`
`WorldY = (ScreenY - CanvasCenter) / Zoom + CanvasCenter - PanY`

## Sprite Transform Pipeline

The final position of a sprite is calculated through a pipeline of properties:

1.  **Base Position (`base_x`, `base_y`)**: Calculated from screen dimensions + `horizontal_percent` + `scroll` parallax.
2.  **Location Behavior (`x`, `y`)**: Value from the animation system (Keyframes). Relative to Base.
3.  **Transient Offsets (`x_offset`, `y_offset`)**: Temporary values used during Interaction (Drag).
4.  **Final World Position**:
    `FinalX = base_x + behavior_x + x_offset`
    `FinalY = base_y + behavior_y + y_offset`

## Interaction Math

### Dragging
To support 1:1 dragging without jumping or drifting:

1.  **Start:** Capture `StartWorldPos` and `StartOffsets`.
2.  **Move:**
    -   `DeltaWorld = CurrentWorldPos - StartWorldPos`.
    -   `NewOffset = StartOffset + DeltaWorld`.
    -   Update `layer.offset = NewOffset`.
3.  **End:**
    -   `BehaviorDelta = NewOffset` (effectively).
    -   `NewBehaviorValue = OldBehaviorValue + BehaviorDelta`.
    -   Save `NewBehaviorValue` to Location Behavior.
    -   **Reset** `layer.offset = 0`.

## Open Questions / Design Decisions
-   **Parallax:** How does `scroll` affect the "World" coordinate? Is "World" the static stage, or the scrolled view?
-   **Scale:** Does Scale affect the `x_offset` interpretation? (Currently no, offsets are pre-scale).
