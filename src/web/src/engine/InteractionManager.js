/**
 * Manages sprite interaction (dragging, scaling, rotating) for the Theatre.
 */
import { createLogger } from '../utils/logger.js';

const log = createLogger('InteractionManager');

export class InteractionManager {
    constructor(theatre) {
        this.theatre = theatre;
        this.isDragging = false;
        this.activeHandle = null; // { type: 'scale' | 'rotate', id?: string }

        // Drag state
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;

        // Initial state for transforms
        this.initialScale = 1.0;
        this.initialRotation = 0;

        this.isCropMode = false;
    }

    setCropMode(enabled) {
        this.isCropMode = enabled;
    }

    handleDragStart(x, y) {
        const worldPos = this.theatre.screenToWorld(x, y);

        const currentSelection = this.theatre.selectionManager.getSelected();
        if (!currentSelection) return false;

        const layer = this.theatre.layersByName.get(currentSelection);
        if (!layer) return false;

        const { width, height } = this.theatre.canvas;
        const { scroll, elapsedTime } = this.theatre;

        // 1. Check for handles first
        const handle = layer.getHandleAtPoint(worldPos.x, worldPos.y, width, height, scroll, elapsedTime);
        if (handle) {
            this.activeHandle = handle;
            this.isDragging = true;
            this.dragStartX = worldPos.x;
            this.dragStartY = worldPos.y;
            this.initialScale = layer._baseScale;
            this.initialRotation = layer.getTransform(height, width, 0, elapsedTime).rotation;

            // Calculate and store stable resize origin (center)
            const tf = layer.getTransform(height, width, 0, elapsedTime);
            const { width: baseW, height: baseH } = layer._getBaseDimensions(height);
            this.resizeOriginX = (layer.scroll_speed * scroll) + layer.x_offset + tf.x + (tf.base_x || 0) + (baseW * tf.scale) / 2;
            this.resizeOriginY = tf.base_y + tf.y + (baseH * tf.scale) / 2;

            // Store initial behavior values (keyframe contributions)
            this.initialBehaviorX = tf.x || 0;
            this.initialBehaviorY = tf.y || 0;

            return true;
        }

        // 2. Check for body drag
        if (layer.containsPoint(worldPos.x, worldPos.y, width, height, scroll, elapsedTime)) {
            this.activeHandle = null;
            this.isDragging = true;
            this.dragStartX = worldPos.x;
            this.dragStartY = worldPos.y;

            // Capture initial behavior values here too for body drag
            const tf = layer.getTransform(height, width, 0, elapsedTime);
            this.initialBehaviorX = tf.x || 0;
            this.initialBehaviorY = tf.y || 0;

            // Store initial offsets (should usually be 0 if we reset on drag end)
            this.initialOffsetX = layer.x_offset;
            this.initialOffsetY = layer.y_offset;

            log.info(`[DRAG START] Sprite: ${currentSelection} | World: (${worldPos.x.toFixed(1)}, ${worldPos.y.toFixed(1)}) | Initial Layer Offset: (${this.initialOffsetX.toFixed(1)}, ${this.initialOffsetY.toFixed(1)}) | Behavior: (${this.initialBehaviorX}, ${this.initialBehaviorY})`);
            return true;
        }
        return false;
    }

    handleDragMove(x, y) {
        if (!this.isDragging) return;

        const selectedSprite = this.theatre.selectionManager.getSelected();
        if (!selectedSprite) return;

        const worldPos = this.theatre.screenToWorld(x, y);
        const layer = this.theatre.layersByName.get(selectedSprite);
        if (!layer) return;

        const dx = worldPos.x - this.dragStartX;
        const dy = worldPos.y - this.dragStartY;

        const { width: _width, height: _height } = this.theatre.canvas;
        const { scroll: _scroll, elapsedTime } = this.theatre;

        if (this.activeHandle) {
            if (this.activeHandle.type === 'scale') {
                // Simplified scaling: use distance from center to calculate new scale
                const centerX = this.resizeOriginX;
                const centerY = this.resizeOriginY;

                const initialDist = Math.sqrt(Math.pow(this.dragStartX - centerX, 2) + Math.pow(this.dragStartY - centerY, 2));
                const currentDist = Math.sqrt(Math.pow(worldPos.x - centerX, 2) + Math.pow(worldPos.y - centerY, 2));

                if (initialDist > 5) { // Threshold to prevent jitter
                    const newScale = this.initialScale * (currentDist / initialDist);

                    // Debug Logging for Resize
                    log.info(`[RESIZE] Mouse: (${worldPos.x.toFixed(1)}, ${worldPos.y.toFixed(1)}) | Center: (${centerX.toFixed(1)}, ${centerY.toFixed(1)}) | Dists: ${initialDist.toFixed(1)} => ${currentDist.toFixed(1)} (${(currentDist / initialDist).toFixed(3)}x) | CalcScale: ${newScale.toFixed(3)}`);

                    if (this.isCropMode) {
                        // Visual indicator for crop? 
                    } else {
                        layer.setScale(newScale, elapsedTime);
                    }
                }
            } else if (this.activeHandle.type === 'rotate') {
                const centerX = this.resizeOriginX;
                const centerY = this.resizeOriginY;

                const initialAngle = Math.atan2(this.dragStartY - centerY, this.dragStartX - centerX);
                const currentAngle = Math.atan2(worldPos.y - centerY, worldPos.x - centerX);

                const angleDiff = (currentAngle - initialAngle) * (180 / Math.PI);
                layer.setRotation(this.initialRotation + angleDiff, elapsedTime);
            }
        } else {
            // Body drag - update position
            // FIX: Use delta relative to visual start position
            // We treat x_offset as a direct visual offset during drag.

            const newXOffset = this.initialOffsetX + dx;
            const newYOffset = this.initialOffsetY + dy;

            // We only update the OFFSET. The base position (behavior) remains static during drag.
            layer.setPosition(newXOffset, newYOffset);

            // Throttled logging (every ~10th frame for visibility without spam)
            if (!this._dragMoveCounter) this._dragMoveCounter = 0;
            this._dragMoveCounter++;
            if (this._dragMoveCounter % 10 === 0) {
                log.info(`[DRAG MOVE] Sprite: ${selectedSprite} | Delta: (${dx.toFixed(1)}, ${dy.toFixed(1)}) | New Offset: (${newXOffset.toFixed(1)}, ${newYOffset.toFixed(1)})`);
            }
        }
    }

    handleDragEnd() {
        if (!this.isDragging) return;

        const selectedSprite = this.theatre.selectionManager.getSelected();
        if (selectedSprite) {
            const layer = this.theatre.layersByName.get(selectedSprite);
            if (layer) {
                if (this.activeHandle) {
                    if (this.activeHandle.type === 'scale') {
                        if (this.isCropMode) {
                            // Handle crop commit if we implement it, for now just log
                            // log.debug("[Theatre] Crop committed (placeholder)");
                        } else if (this.theatre.onSpriteScaleChanged) {
                            this.theatre.onSpriteScaleChanged(selectedSprite, layer._baseScale, this.theatre.elapsedTime);
                        }
                    } else if (this.activeHandle.type === 'rotate' && this.theatre.onSpriteRotationChanged) {
                        const tf = layer.getTransform(this.theatre.canvas.height, this.theatre.canvas.width, 0, this.theatre.elapsedTime);
                        this.theatre.onSpriteRotationChanged(selectedSprite, tf.rotation);
                    }
                } else if (this.theatre.onSpritePositionChanged) {
                    // FIX: Save logic must distinguish between base behavior and keyframes.
                    const isBasePosition = this.theatre.elapsedTime < 0.1;
                    const finalX = isBasePosition ? layer.x_offset : (layer.x_offset - this.initialOffsetX) + this.initialBehaviorX;
                    const finalY = isBasePosition ? layer.y_offset : (layer.y_offset - this.initialOffsetY) + this.initialBehaviorY;

                    log.info(`[DRAG END] Sprite: ${selectedSprite} | Relative Offset: (${finalX.toFixed(1)}, ${finalY.toFixed(1)}) | Saving...`);

                    // Save the RELATIVE offset
                    this.theatre.onSpritePositionChanged(selectedSprite, finalX, finalY, this.theatre.elapsedTime);

                    // Offset reset removed to prevent visual jump. 
                    // New config will eventually overwrite these values smoothly.
                }
            }
        }

        this.isDragging = false;
        this.activeHandle = null;
        this._dragMoveCounter = 0; // Reset counter
    }
}
