import { useEffect, useRef, useState, useCallback } from 'react';
import { Theatre } from '../engine/Theatre';
import { Icon } from './Icon';
import { Button } from './Button';
import './TheatreStage.css';
import { KeymapHelpDialog } from './KeymapHelpDialog';
import { createLogger } from '../utils/logger';
import { useCameraController } from '../hooks/useCameraController';
import { useDraggable } from '../hooks/useDraggable';
import { ASSET_BASE, API_BASE } from '../config';
import { ExportDialog } from './ExportDialog';

const log = createLogger('TheatreStage');

export function TheatreStage({
    scene,
    sceneName,
    assetBaseUrl,
    style,
    onTelemetry,
    debugMode = false,
    layerVisibility,
    onToggleVisibility,
    onSpriteSelected,
    onSpritePositionChanged,
    onSpriteScaleChanged,
    onSpriteRotationChanged,
    onAddSpriteRequested,
    selectedSprite,
    currentTime,
    onTimeUpdate,
    isPlaying = false,
    isExpanded,
    toggleExpand,
    // New Props for Unified Toolbar
    isSpriteVisible,
    onToggleSpriteVisibility,
    onRemoveSprite,
    onAddBehavior,
    onSave,
    hasChanges,
    onPlayPause,
    inputContext = 'vis', // 'vis' | 'timeline' | 'list'
    onTimelineArrow,
    onListArrow,
    userId = 'default'
}) {
    const canvasRef = useRef(null);
    const theatreRef = useRef(null);
    const containerRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isPaused, setIsPaused] = useState(true);
    const [isCropMode, setIsCropMode] = useState(false);
    const [cursorStyle, setCursorStyle] = useState('pointer');
    const [showLayersPanel, setShowLayersPanel] = useState(false);
    const [showKeymap, setShowKeymap] = useState(false);
    const [localRotation, setLocalRotation] = useState(0);
    const isPausedRef = useRef(isPaused);
    const lastSpriteRef = useRef(null);
    // Track pending keyboard position to avoid stale reads during rapid keypresses
    // This bypasses the React state update delay
    const pendingKeyboardPositionRef = useRef(null);

    // Dynamic Asset Base URL resolution
    const resolvedAssetBaseUrl = assetBaseUrl || (ASSET_BASE + '/assets');

    const [showExportDialog, setShowExportDialog] = useState(false);



    const handleExportVideo = async ({ duration }) => {
        log.info(`Requesting export for scene ${sceneName} duration ${duration}s`);
        try {
            const response = await fetch(`${API_BASE}/api/export`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: userId,
                    scene_name: sceneName,
                    duration: duration,
                    width: 1280,
                    height: 720,
                    fps: 30
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || 'Export failed');
            }

            return await response.json();
        } catch (error) {
            log.error('Export error:', error);
            throw error;
        }
    };

    // Camera Controller - single source of truth
    const {
        zoom, panX, panY, state: _cameraState,
        setZoom, setPan: _setPan, reset: resetCamera, handleWheel: cameraHandleWheel, controller: cameraController
    } = useCameraController(null, sceneName ? `papeterie-camera-${sceneName}` : null); // Don't pass ref, we bind manually below

    // Draggable toolbar positions - SCENE SPECIFIC
    const cameraToolbarRef = useRef(null);
    const spriteToolbarRef = useRef(null);
    const { position: cameraToolbarPos, startDrag: startCameraDrag } = useDraggable(
        `papeterie-toolbar-camera-pos-${sceneName}`,
        null, // null = use default CSS positioning
        { constrainToParent: true }
    );
    const { position: spriteToolbarPos, startDrag: startSpriteDrag } = useDraggable(
        `papeterie-toolbar-sprite-pos-${sceneName}`,
        null,
        { constrainToParent: true }
    );

    // Derive pan object for compatibility
    const pan = { x: panX, y: panY };

    useEffect(() => {
        isPausedRef.current = isPaused;
    }, [isPaused]);

    // Sync isPlaying prop with local isPaused and Theatre engine
    useEffect(() => {
        // Debug prop availability
        if (inputContext === 'list') {
            // log.debug(`[TheatreStage] List Context Active. onListArrow present: ${!!onListArrow}`);
        }

        const shouldBePaused = !isPlaying;
        if (isPaused !== shouldBePaused) {
            setIsPaused(shouldBePaused);
            if (theatreRef.current) {
                if (shouldBePaused) theatreRef.current.pause();
                else theatreRef.current.resume();
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isPlaying]);

    // Sync debugMode - Convert mode string to boolean
    // 'on' -> always show, 'off' -> never show, 'auto' -> show only when sprite selected
    useEffect(() => {
        if (theatreRef.current) {
            let effectiveDebugMode = false;
            if (debugMode === 'on' || debugMode === true) {
                effectiveDebugMode = true;
            } else if (debugMode === 'auto') {
                effectiveDebugMode = !!selectedSprite;
            }
            // 'off' or false -> effectiveDebugMode remains false
            theatreRef.current.debugMode = effectiveDebugMode;
        }
    }, [debugMode, selectedSprite]);

    // Sync Layer Visibility
    useEffect(() => {
        if (theatreRef.current && layerVisibility) {
            Object.entries(layerVisibility).forEach(([name, visible]) => {
                theatreRef.current.setLayerVisibility(name, visible);
            });
        }
    }, [layerVisibility]);

    // Sync selected sprite
    useEffect(() => {
        if (theatreRef.current) {
            theatreRef.current.selectSprite(selectedSprite, true);
        }
    }, [selectedSprite]);

    // Sync time (seek)
    useEffect(() => {
        if (theatreRef.current && currentTime !== undefined && Math.abs(theatreRef.current.elapsedTime - currentTime) > 0.1) {
            theatreRef.current.setTime(currentTime);
        }
    }, [currentTime]);

    // Separated cleanup/init to avoid reloading images on every prop change
    useEffect(() => {
        if (!canvasRef.current) return;

        // Cleanup previous instance
        if (theatreRef.current) {
            theatreRef.current.stop();
        }

        const userType = 'default';
        const theatre = new Theatre(canvasRef.current, scene, sceneName, resolvedAssetBaseUrl, userType);
        theatre.onTelemetry = onTelemetry;
        // Initial debugMode: Convert mode string to boolean (same logic as sync effect)
        theatre.debugMode = debugMode === 'on' || debugMode === true || (debugMode === 'auto' && !!selectedSprite);
        theatreRef.current = theatre;

        // CRITICAL: Explicitly bind camera controller to the new Theatre instance
        if (cameraController) {
            log.debug(`Binding CameraController to new Theatre instance: ${sceneName}`);
            cameraController.bindTheatre(theatre);
        }

        // Wire up interaction callbacks (initial)
        theatre.onSpriteSelected = onSpriteSelected;
        theatre.onSpritePositionChanged = onSpritePositionChanged;
        theatre.onSpriteScaleChanged = onSpriteScaleChanged;
        theatre.onSpriteRotationChanged = onSpriteRotationChanged;
        theatre.onTimeUpdate = onTimeUpdate;

        // Track if this effect has been cleaned up (for async race condition prevention)
        let cancelled = false;

        const init = async () => {
            await theatre.initialize();

            // CRITICAL: Check if cleanup has already run before starting
            if (cancelled) {
                log.debug(`[${sceneName}] Init completed but effect was already cleaned up - not starting`);
                return;
            }

            // Apply initial state
            theatre.cameraZoom = zoom;
            theatre.cameraPanX = pan.x;
            theatre.cameraPanY = pan.y;
            theatre.selectSprite(selectedSprite, true);

            if (layerVisibility) {
                Object.entries(layerVisibility).forEach(([name, visible]) => {
                    theatre.setLayerVisibility(name, visible);
                });
            }

            if (isPausedRef.current) {
                theatre.pause();
            }
            theatre.start();

            // CRITICAL: Zoom Fix - Attach wheel listener here to ensure it binds to the correct canvas
            // and re-attaches if the scene name or other structural props change.
            const onWheel = (e) => {
                cameraHandleWheel(e, theatre.canvas);
            };
            theatre.canvas.addEventListener('wheel', onWheel, { passive: false });
            theatre._cleanupWheel = () => theatre.canvas.removeEventListener('wheel', onWheel);
        };

        init();

        // CRITICAL FIX: Capture the theatre instance in a closure for proper cleanup.
        // Previously, the cleanup function read theatreRef.current, but by the time cleanup runs,
        // theatreRef.current has already been reassigned to the NEW theatre instance.
        // This caused the cleanup to clean up the wrong instance's wheel listener.
        const theatreToCleanup = theatre;
        return () => {
            cancelled = true; // Prevent async init from starting the loop
            log.debug(`[${sceneName}] Cleaning up Theatre instance`);
            theatreToCleanup._cleanupWheel?.();
            theatreToCleanup.stop();
        };
        // Dependency list reduced to structural changes only
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sceneName, assetBaseUrl]);

    // Handle Scene Data Updates (Prop changes) without reloading
    useEffect(() => {
        if (theatreRef.current && scene) {
            theatreRef.current.updateScene(scene);

            // Re-apply pending keyboard offsets if they exist for the current selection
            // This prevents the "rollback" jitter when stale React props arrive after a move
            const pending = pendingKeyboardPositionRef.current;
            if (pending && pending.sprite === selectedSprite) {
                const layer = theatreRef.current.layersByName.get(selectedSprite);
                if (layer) {
                    layer.x_offset = pending.x_offset;
                    layer.y_offset = pending.y_offset;
                }
            }

            // Re-apply visibility as updateScene might have re-created layers
            if (layerVisibility) {
                Object.entries(layerVisibility).forEach(([name, visible]) => {
                    theatreRef.current.setLayerVisibility(name, visible);
                });
            }
        }
    }, [scene, selectedSprite, layerVisibility]);

    // Keep callbacks fresh
    useEffect(() => {
        if (theatreRef.current) {
            theatreRef.current.onSpriteSelected = onSpriteSelected;
            theatreRef.current.onSpritePositionChanged = onSpritePositionChanged;
            theatreRef.current.onSpriteScaleChanged = onSpriteScaleChanged;
            theatreRef.current.onSpriteRotationChanged = onSpriteRotationChanged;
            theatreRef.current.onTimeUpdate = onTimeUpdate;
        }
    }, [onSpriteSelected, onSpritePositionChanged, onSpriteScaleChanged, onSpriteRotationChanged, onTimeUpdate]);

    // Sync local rotation when sprite selection or scene changes
    useEffect(() => {
        // Only clear pending keyboard position if the selection actually changes to a different sprite
        if (selectedSprite !== lastSpriteRef.current) {
            pendingKeyboardPositionRef.current = null;
            lastSpriteRef.current = selectedSprite;
        }

        if (!selectedSprite || !scene) {
            setLocalRotation(0);
            return;
        }
        const layer = scene.layers.find(l => l.sprite_name === selectedSprite);
        if (layer) {
            const loc = (layer.behaviors || []).find(b => b.type === 'location' && b.time_offset === undefined);
            const rotation = loc?.rotation ?? layer.rotation ?? 0;
            setLocalRotation(rotation);
        }
    }, [selectedSprite, scene]);

    // Reusable function to recenter camera if sprite is out of view
    const recenterCameraOnSprite = useCallback((spriteName) => {
        if (!spriteName || !theatreRef.current || !canvasRef.current || !cameraController) {
            return;
        }

        // Get the layer for the sprite
        const layer = theatreRef.current.layersByName?.get(spriteName);
        if (!layer) {
            log.debug(`Camera pan skipped: sprite "${spriteName}" not found in theatre`);
            return;
        }

        // Get canvas dimensions
        const canvas = canvasRef.current;
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;

        // Skip if layer doesn't have getTransform method (mock objects in tests)
        if (typeof layer.getTransform !== 'function') {
            log.debug(`Camera pan skipped: layer for "${spriteName}" does not have getTransform method`);
            return;
        }

        // Get sprite's current position in world coordinates
        const time = currentTime || 0;
        const transform = layer.getTransform(canvasHeight, canvasWidth, theatreRef.current.scroll, time);

        // The transform already contains base_x and base_y which include the offsets
        // So the sprite's world position is simply base + offset from transform
        const spriteWorldX = (transform.base_x || 0) + (transform.x || 0);
        const spriteWorldY = (transform.base_y || 0) + (transform.y || 0);

        // Calculate Sprite AABB
        // We use the base dimensions and apply scale.
        // Rotation is ignored for AABB check as per plan, to keep it simple and sufficient.
        // Guard for mock layers that don't have _getBaseDimensions
        if (typeof layer._getBaseDimensions !== 'function') {
            log.debug(`Camera pan skipped: layer for "${spriteName}" does not have _getBaseDimensions method`);
            return;
        }
        const baseDims = layer._getBaseDimensions(canvasHeight);
        const spriteW = baseDims.width * transform.scale;
        const spriteH = baseDims.height * transform.scale;

        const spriteLeft = spriteWorldX - spriteW / 2;
        const spriteRight = spriteWorldX + spriteW / 2;
        const spriteTop = spriteWorldY - spriteH / 2;
        const spriteBottom = spriteWorldY + spriteH / 2;

        // Calculate Viewport World Bounds
        // screenToWorld(0,0) is top-left in world space
        // screenToWorld(w,h) is bottom-right in world space
        const tl = theatreRef.current.screenToWorld(0, 0);
        const br = theatreRef.current.screenToWorld(canvasWidth, canvasHeight);

        // Important: Y axis might be inverted depending on engine coordinate system
        // Typically screen/canvas Y increases downwards.
        // Let's assume standard behavior:
        // Viewport X range: [tl.x, br.x]
        // Viewport Y range: [tl.y, br.y] (if tl.y < br.y) or [br.y, tl.y]

        const viewLeft = Math.min(tl.x, br.x);
        const viewRight = Math.max(tl.x, br.x);
        const viewTop = Math.min(tl.y, br.y);
        const viewBottom = Math.max(tl.y, br.y);

        // Check if Sprite intersects Viewport
        // Intersection means: NOT (sprite is to left OR sprite is to right OR sprite is above OR sprite is below view)
        const isVisible = !(
            spriteRight < viewLeft ||
            spriteLeft > viewRight ||
            spriteBottom < viewTop ||
            spriteTop > viewBottom
        );

        if (isVisible) {
            log.debug(`[Camera] Sprite "${spriteName}" is visible. Skipping recenter.`);
            return;
        }

        // Log detailed sprite position info for debugging
        log.info(`[SPRITE MOVED] "${spriteName}":
  - World Position: (${spriteWorldX.toFixed(1)}, ${spriteWorldY.toFixed(1)})
  - Bounds: [${spriteLeft.toFixed(1)}, ${spriteRight.toFixed(1)}] x [${spriteTop.toFixed(1)}, ${spriteBottom.toFixed(1)}]
  - Viewport: [${viewLeft.toFixed(1)}, ${viewRight.toFixed(1)}] x [${viewTop.toFixed(1)}, ${viewBottom.toFixed(1)}]
  - Action: Recentering (Out of View)`);

        // Calculate the pan needed to center the sprite in the viewport
        const targetPanX = canvasWidth / 2 - spriteWorldX;
        const targetPanY = canvasHeight / 2 - spriteWorldY;

        log.debug(`Panning camera to sprite "${spriteName}" at world pos(${spriteWorldX.toFixed(1)}, ${spriteWorldY.toFixed(1)}), pan: (${targetPanX.toFixed(1)}, ${targetPanY.toFixed(1)})`);

        // Apply the pan using the camera controller
        cameraController.setPan(targetPanX, targetPanY);
    }, [currentTime, cameraController]);

    // Pan camera to selected sprite on selection
    useEffect(() => {
        recenterCameraOnSprite(selectedSprite);
    }, [selectedSprite, recenterCameraOnSprite]);

    const updateTheatreRotation = (deg) => {
        if (theatreRef.current && selectedSprite) {
            const layer = theatreRef.current.layersByName.get(selectedSprite);
            if (layer) {
                layer.setRotation(deg, currentTime || 0);
            }
        }
    };


    // Resize Observer Logic(Static)
    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current && canvasRef.current) {
                const { width, height } = containerRef.current.getBoundingClientRect();
                canvasRef.current.width = width;
                canvasRef.current.height = height;
            }
        };
        handleResize();
        const resizeObserver = new ResizeObserver(handleResize);
        if (containerRef.current) resizeObserver.observe(containerRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    const handleMouseDown = (e) => {
        if (!theatreRef.current) return;
        const rect = e.target.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Log mouse press with position information
        const worldPos = theatreRef.current.screenToWorld(x, y);
        log.info(`[MOUSE PRESSED]Screen: (${x.toFixed(1)
            }, ${y.toFixed(1)}) | World: (${worldPos.x.toFixed(1)}, ${worldPos.y.toFixed(1)}) | Selected: ${selectedSprite || 'none'} `);

        // Shift-Click to add sprite (always works)
        if (e.shiftKey && onAddSpriteRequested) {
            onAddSpriteRequested();
            return;
        }

        // Try to drag (handles or body)
        if (theatreRef.current.handleDragStart(x, y)) {
            setIsDragging(true);
            // Update cursor based on what we're dragging
            const handle = theatreRef.current.activeHandle;
            if (handle) {
                if (handle.type === 'rotate') setCursorStyle('crosshair');
                else if (handle.type === 'scale') {
                    // Use the same logic as mousemove to determine specific scale cursor
                    if (handle.id === 'tl' || handle.id === 'br') setCursorStyle('nwse-resize');
                    else if (handle.id === 'tr' || handle.id === 'bl') setCursorStyle('nesw-resize');
                    else if (handle.id === 'mt' || handle.id === 'mb') setCursorStyle('ns-resize');
                    else if (handle.id === 'ml' || handle.id === 'mr') setCursorStyle('ew-resize');
                }
            } else {
                setCursorStyle('grabbing');
            }
        } else {
            const clicked = theatreRef.current.handleCanvasClick(x, y, e.shiftKey);
            if (clicked || e.shiftKey) { // Always update if shift used (toggle)
                const selected = theatreRef.current.getSelectedSprite();
                // Get all selected sprites from manager
                const allSelected = Array.from(theatreRef.current.selectionManager.selectedSprites);

                if (onSpriteSelected) {
                    onSpriteSelected(selected, allSelected);
                }
            } else if (!clicked) {
                // Clicked empty space without shift -> deselect
                if (onSpriteSelected) onSpriteSelected(null, []);
            }
        }
    };

    const handleMouseMove = (e) => {
        if (!theatreRef.current) return;
        const rect = e.target.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        theatreRef.current.setMousePosition(x, y);

        if (isDragging) {
            theatreRef.current.handleDragMove(x, y);
        } else {
            // Check for handles
            const handle = theatreRef.current.getHandleAtPoint(x, y);
            const worldPos = theatreRef.current.screenToWorld(x, y);
            const layer = selectedSprite ? theatreRef.current.layersByName?.get(selectedSprite) : null;
            const isOverSprite = layer?.containsPoint?.(worldPos.x, worldPos.y, theatreRef.current.canvas.width, theatreRef.current.canvas.height, theatreRef.current.scroll, theatreRef.current.elapsedTime);

            if (handle) {
                if (handle.type === 'rotate') setCursorStyle('crosshair');
                else if (handle.type === 'scale') {
                    if (handle.id === 'tl' || handle.id === 'br') setCursorStyle('nwse-resize');
                    else if (handle.id === 'tr' || handle.id === 'bl') setCursorStyle('nesw-resize');
                    else if (handle.id === 'mt' || handle.id === 'mb') setCursorStyle('ns-resize');
                    else if (handle.id === 'ml' || handle.id === 'mr') setCursorStyle('ew-resize');
                }
            } else if (isOverSprite) {
                setCursorStyle('grab');
            } else {
                setCursorStyle('default');
            }
        }
    };

    const handleMouseUp = (e) => {
        if (!theatreRef.current) return;

        // Log mouse release with position information
        if (isDragging) {
            const rect = e?.target?.getBoundingClientRect();
            if (rect) {
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const worldPos = theatreRef.current.screenToWorld(x, y);
                log.info(`[MOUSE RELEASED]Screen: (${x.toFixed(1)}, ${y.toFixed(1)}) | World: (${worldPos.x.toFixed(1)}, ${worldPos.y.toFixed(1)}) | Sprite: ${selectedSprite || 'none'} `);
            } else {
                log.info(`[MOUSE RELEASED]Sprite: ${selectedSprite || 'none'} (outside canvas)`);
            }

            theatreRef.current.handleDragEnd();
            setIsDragging(false);
            setCursorStyle('pointer');

            // Also clear keyboard pending positions on drag end to ensure sync
            pendingKeyboardPositionRef.current = null;
        }
    };

    // handleWheel moved to native listener effect

    // Keyboard Controls
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Ignore if input/textarea is focused
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

            // Space Bar: Play/Pause
            if (e.code === 'Space') {
                const activeEl = document.activeElement;
                const isStringInput = (activeEl?.tagName === 'INPUT' && (['text', 'password', 'email', 'search', 'url'].includes(activeEl.type) || !activeEl.type)) || activeEl?.tagName === 'TEXTAREA';

                if (!isStringInput) {
                    e.preventDefault(); // Prevent scrolling
                    if (onPlayPause) {
                        onPlayPause();
                    } else if (theatreRef.current) {
                        theatreRef.current.togglePause();
                        setIsPaused(theatreRef.current.isPaused);
                    }
                    return;
                }
            }

            // Sprite Manipulation Controls
            if (!theatreRef.current || !selectedSprite) return;

            const layer = theatreRef.current.layersByName.get(selectedSprite);
            if (!layer) return;

            const isShift = e.shiftKey;

            // Note: Step calculation happens inside movement block to apply zoom

            const scaleDelta = isShift ? 0.5 : 0.1;

            let handled = false;

            // Movement (Arrow Keys)
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {

                // Context-Aware Override: Timeline Mode
                if (inputContext === 'timeline' && onTimelineArrow) {
                    console.log(`[TheatreStage] Arrow Key in Timeline Context: ${e.code}. Modifiers:`, { shiftKey: e.shiftKey });
                    e.preventDefault();
                    onTimelineArrow(e.code, { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey });
                    return;
                } else if (inputContext === 'timeline' && !onTimelineArrow) {
                    console.warn('[TheatreStage] Timeline context but no handler!');
                }

                // Context-Aware Override: List Mode
                if (inputContext === 'list' && onListArrow) {
                    console.log(`[TheatreStage] Arrow Key in List Context: ${e.code}. Modifiers:`, { shiftKey: e.shiftKey });
                    e.preventDefault();
                    onListArrow(e.code, { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey });
                    return;
                }

                // Prevent scrolling immediately
                e.preventDefault();
                // Discrete Step Logic
                let step = 10;
                const zoom = theatreRef.current.cameraZoom || 1;

                if (e.shiftKey) step = 50;
                else if (e.ctrlKey || e.metaKey) step = 1;

                const dist = step / zoom;

                let dx = 0;
                let dy = 0;
                if (e.code === 'ArrowUp') dy = -1;
                if (e.code === 'ArrowDown') dy = 1;
                if (e.code === 'ArrowLeft') dx = -1;
                if (e.code === 'ArrowRight') dx = 1;

                if (dx !== 0 || dy !== 0) {
                    // Get transform for behavior offsets
                    const tf = layer.getTransform(theatreRef.current.canvas.height, theatreRef.current.canvas.width, theatreRef.current.scroll, theatreRef.current.elapsedTime);

                    // Use pending position ref if available (during rapid keypresses)
                    // This prevents stale reads from layer.x_offset which may be reset by async updateFromConfig
                    let currentRelX, currentRelY;
                    if (pendingKeyboardPositionRef.current?.sprite === selectedSprite) {
                        // Use the last position we set via keyboard (which are offsets)
                        currentRelX = pendingKeyboardPositionRef.current.x_offset + (tf.x || 0);
                        currentRelY = pendingKeyboardPositionRef.current.y_offset + (tf.y || 0);
                    } else {
                        // First keypress or different sprite - read from layer
                        currentRelX = layer.x_offset + (tf.x || 0);
                        currentRelY = layer.y_offset + (tf.y || 0);
                    }

                    const nextX = currentRelX + (dx * dist);
                    const nextY = currentRelY + (dy * dist);

                    const nextXOffset = nextX - (tf.x || 0);
                    const nextYOffset = nextY - (tf.y || 0);

                    // Update engine immediately
                    layer.setPosition(nextXOffset, nextYOffset);

                    // Track pending offsets to avoid stale reads and rolled-back configs
                    pendingKeyboardPositionRef.current = {
                        sprite: selectedSprite,
                        x_offset: nextXOffset,
                        y_offset: nextYOffset
                    };

                    // Save to config
                    if (onSpritePositionChanged) {
                        onSpritePositionChanged(selectedSprite, nextX, nextY, theatreRef.current.elapsedTime);
                    }

                    // Auto-pan camera to keep sprite visible if it moves out of view
                    recenterCameraOnSprite(selectedSprite);
                }
                handled = true;
            }



            // Scaling (+/- Keys) or Zooming
            if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
                const isPlus = (e.key === '+' || e.key === '='); // Handle unshifted = as +

                if (selectedSprite) {
                    const tf = layer.getTransform(theatreRef.current.canvas.height, theatreRef.current.canvas.width, 0, theatreRef.current.elapsedTime);
                    const visualScale = tf.scale;

                    let newScale = isPlus ? (visualScale + scaleDelta) : (visualScale - scaleDelta);
                    if (newScale < 0.001) newScale = 0.001; // Safety clamp

                    if (onSpriteScaleChanged) {
                        onSpriteScaleChanged(selectedSprite, newScale, theatreRef.current.elapsedTime);
                    }
                } else {
                    // Global Zoom if NO sprite selected
                    const zoomFactor = isPlus ? 1.2 : (1 / 1.2);
                    setZoom(zoom * zoomFactor);
                }
                handled = true;
            }

            if (handled) {
                e.preventDefault();
                e.stopPropagation();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [selectedSprite, onPlayPause, onSpritePositionChanged, onSpriteScaleChanged, inputContext, onTimelineArrow, onListArrow, zoom, setZoom, recenterCameraOnSprite]);

    return (
        <div ref={containerRef} className="theatre-stage-container" style={{ ...style }}>
            <canvas
                ref={canvasRef}
                className="theatre-canvas"
                style={{ cursor: cursorStyle }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            // onWheel handled by native listener
            />



            {/* Top Right Controls: Zen Mode & Camera */}
            <div
                ref={cameraToolbarRef}
                className="theatre-toolbar theatre-toolbar-vertical theatre-toolbar-container"
                style={{
                    // Use custom position if set, otherwise default to top-right
                    top: cameraToolbarPos ? cameraToolbarPos.y : 12,
                    left: cameraToolbarPos ? cameraToolbarPos.x : undefined,
                    right: cameraToolbarPos ? undefined : 12
                }}
            >
                {/* Drag Handle */}
                <div
                    className="toolbar-drag-handle"
                    onMouseDown={(e) => startCameraDrag(e, cameraToolbarRef.current, containerRef.current)}
                    title="Drag to move toolbar"
                />
                {/* Layers Panel Hanging Off Right Side */}
                {showLayersPanel && scene && (() => {
                    const zLevels = [...new Set((scene.layers || []).map(l => l.z_depth || 0))].sort((a, b) => b - a);
                    return (
                        <div className="theatre-layers-panel">
                            {zLevels.map(z => {
                                const layersAtZ = (scene.layers || []).filter(l => (l.z_depth || 0) === z);
                                const allVisible = layersAtZ.every(l =>
                                    layerVisibility ? (layerVisibility[l.sprite_name] !== false) : true
                                );
                                return (
                                    <div
                                        key={z}
                                        className="layer-z-item"
                                        onClick={() => {
                                            if (onToggleVisibility) {
                                                const targetState = !allVisible;
                                                layersAtZ.forEach(l => {
                                                    const isVisible = layerVisibility ? (layerVisibility[l.sprite_name] !== false) : true;
                                                    if (isVisible !== targetState) {
                                                        onToggleVisibility(l.sprite_name);
                                                    }
                                                });
                                            }
                                        }}
                                        title={`Z - Level ${z}: ${layersAtZ.map(l => l.sprite_name).join(', ')} `}
                                    >
                                        <span
                                            className="layer-z-label"
                                            style={{ color: allVisible ? 'white' : 'var(--color-text-muted)' }}
                                        >
                                            {z}
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={allVisible}
                                            onChange={() => { }}
                                            className="layer-z-checkbox"
                                            style={{ opacity: allVisible ? 1 : 0.5 }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    );
                })()}
                {toggleExpand && (
                    <Button
                        variant="icon"
                        active={isExpanded}
                        onClick={toggleExpand}
                        title={isExpanded ? "Collapse" : "Maximize (Zen Mode)"}
                        icon={isExpanded ? "close" : "maximize"}
                    />
                )}

                <Button
                    variant="icon"
                    active={showLayersPanel}
                    onClick={() => setShowLayersPanel(!showLayersPanel)}
                    title="Toggle Layers Panel"
                    icon="background"
                />

                <div className="theatre-toolbar-divider theatre-toolbar-divider-v"></div>

                <div className="theatre-button-group">


                    <Button
                        variant="icon"
                        onClick={() => {
                            log.debug('Button Zoom In');
                            setZoom(zoom * 1.2);
                        }}
                        title="Zoom In"
                        icon="zoomIn"
                    />
                    <Button
                        variant="icon"
                        onClick={() => {
                            log.debug('Button Zoom Out');
                            setZoom(zoom / 1.2);
                        }}
                        title="Zoom Out"
                        icon="zoomOut"
                    />
                    <Button
                        variant="icon"
                        onClick={() => resetCamera()}
                        title="Reset View"
                        disabled={zoom === 1.0 && pan.x === 0 && pan.y === 0}
                        icon="revert"
                    />

                    <div className="theatre-toolbar-divider theatre-toolbar-divider-h my-1 bg-transparent border-t border-white/10" style={{ height: '0', width: '100%' }}></div>

                    <Button
                        variant="icon"
                        onClick={() => {
                            // Pause playback before opening export
                            if (!isPaused) {
                                if (onPlayPause) onPlayPause();
                                else theatreRef.current?.pause();
                            }
                            setShowExportDialog(true);
                        }}
                        title="Export Video"
                        icon="share"
                    />

                    <Button
                        variant="icon"
                        active={showKeymap}
                        onClick={() => setShowKeymap(true)}
                        title="Keyboard Shortcuts"
                        icon="keyboard"
                    />
                </div>
            </div>

            <KeymapHelpDialog isOpen={showKeymap} onClose={() => setShowKeymap(false)} />

            <ExportDialog
                isOpen={showExportDialog}
                onClose={() => setShowExportDialog(false)}
                sceneName={sceneName}
                onExport={handleExportVideo}
            />

            {/* Bottom Right Unified Toolbar */}
            <div
                ref={spriteToolbarRef}
                className="sprite-toolbar-container"
                style={{
                    // Use custom position if set, otherwise default to bottom-right
                    bottom: spriteToolbarPos ? undefined : 20,
                    top: spriteToolbarPos ? spriteToolbarPos.y : undefined,
                    left: spriteToolbarPos ? spriteToolbarPos.x : undefined,
                    right: spriteToolbarPos ? undefined : 20
                }}
            >
                {selectedSprite && (
                    <div className="theatre-toolbar theatre-toolbar-horizontal">
                        {/* Drag Handle */}
                        <div
                            className="toolbar-drag-handle"
                            onMouseDown={(e) => startSpriteDrag(e, spriteToolbarRef.current, containerRef.current)}
                            title="Drag to move toolbar"
                        />
                        {/* Play/Pause Sprite */}


                        {/* Add Behavior - Moved Next to Play */}
                        {onAddBehavior && (
                            <Button
                                variant="icon"
                                size="sm"
                                onClick={onAddBehavior}
                                title="Add Behavior"
                                icon="add"
                            />
                        )}

                        <div className="theatre-toolbar-divider theatre-toolbar-divider-h" />

                        {/* Rotation */}
                        {onSpriteRotationChanged && (
                            <div className="rotation-control">
                                <Button
                                    variant="icon"
                                    size="sm"
                                    onClick={() => {
                                        let nextRot = (localRotation + 90);
                                        if (nextRot > 180) nextRot -= 360;

                                        const layer = scene.layers.find(l => l.sprite_name === selectedSprite);
                                        const loc = (layer?.behaviors || []).find(b => b.type === 'location' && b.time_offset !== undefined && Math.abs(b.time_offset - (currentTime || 0)) < 0.2);
                                        const targetDesc = loc ? `Behavior at ${loc.time_offset} s` : "Base Rotation";

                                        log.debug(`Rotating sprite ${selectedSprite} (${targetDesc}) by 90° to ${nextRot}°`);
                                        setLocalRotation(nextRot);
                                        updateTheatreRotation(nextRot);
                                        onSpriteRotationChanged(selectedSprite, nextRot, currentTime || 0);
                                    }}
                                    title="Click to rotate 90°"
                                    icon="rotate"
                                />
                                <input
                                    type="range"
                                    min="-180"
                                    max="180"
                                    value={localRotation}
                                    onChange={(e) => {
                                        const val = parseFloat(e.target.value);
                                        setLocalRotation(val);
                                        updateTheatreRotation(val);
                                    }}
                                    onMouseUp={() => {
                                        const layer = scene.layers.find(l => l.sprite_name === selectedSprite);
                                        const loc = (layer?.behaviors || []).find(b => b.type === 'location' && b.time_offset !== undefined && Math.abs(b.time_offset - (currentTime || 0)) < 0.2);
                                        const targetDesc = loc ? `Behavior at ${loc.time_offset} s` : "Base Rotation";

                                        log.debug(`Rotation slider interaction end: ${selectedSprite} (${targetDesc}) at ${localRotation}°`);
                                        onSpriteRotationChanged(selectedSprite, localRotation, currentTime || 0);
                                    }}
                                    onTouchEnd={() => {
                                        log.debug(`Rotation slider interaction(touch) end: ${selectedSprite} at ${localRotation}°`);
                                        onSpriteRotationChanged(selectedSprite, localRotation, currentTime || 0);
                                    }}
                                    onKeyUp={() => {
                                        log.debug(`Rotation slider keyboard interaction end: ${selectedSprite} at ${localRotation}°`);
                                        onSpriteRotationChanged(selectedSprite, localRotation, currentTime || 0);
                                    }}
                                    className="rotation-slider"
                                    title="Rotate Sprite"
                                />
                            </div>
                        )}

                        <div className="theatre-toolbar-divider theatre-toolbar-divider-h" />

                        {/* Toggle Visibility */}
                        {onToggleSpriteVisibility && (
                            <Button
                                variant="icon"
                                size="sm"
                                onClick={onToggleSpriteVisibility}
                                title={isSpriteVisible ? "Hide Sprite" : "Show Sprite"}
                                active={isSpriteVisible}
                                style={{ opacity: isSpriteVisible ? 1 : 0.5 }}
                                icon={isSpriteVisible ? "visible" : "hidden"}
                            />
                        )}

                        {/* Crop - Toggle Mode */}
                        <Button
                            variant="icon"
                            size="sm"
                            active={isCropMode}
                            title={isCropMode ? "Exit Crop Mode" : "Crop Sprite"}
                            onClick={() => {
                                const newMode = !isCropMode;
                                setIsCropMode(newMode);
                                if (theatreRef.current) theatreRef.current.setCropMode(newMode);
                            }}
                            icon="crop"
                        />

                        {/* Remove */}
                        {onRemoveSprite && (
                            <Button
                                variant="icon"
                                size="sm"
                                onClick={onRemoveSprite}
                                title="Remove from Scene"
                                icon="close"
                            />
                        )}

                        {/* Save */}
                        {onSave && (
                            <>
                                <div className="theatre-toolbar-divider theatre-toolbar-divider-h" />
                                <Button
                                    variant="icon"
                                    size="sm"
                                    onClick={hasChanges ? onSave : undefined}
                                    title={hasChanges ? "Save Changes" : "No Changes to Save"}
                                    disabled={!hasChanges}
                                    icon="save"
                                />
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
