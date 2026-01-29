import { useEffect, useRef, useState, useCallback } from 'react';
import { Theatre } from '../../../engine/Theatre';
import { useCameraController } from '../../../hooks/useCameraController';
import { useDraggable } from '../../../hooks/useDraggable';
import { ASSET_BASE, API_BASE } from '../../../config';
import { createLogger } from '../../../utils/logger';

const log = createLogger('useTheatreStage');

export function useTheatreStage({
    scene,
    sceneName,
    assetBaseUrl,
    onTelemetry,
    debugMode,
    layerVisibility,
    onSpriteSelected,
    onSpritePositionChanged,
    onSpriteScaleChanged,
    onSpriteRotationChanged,
    onAddSpriteRequested,
    selectedSprite,
    currentTime,
    onTimeUpdate,
    isPlaying,
    onPlayPause,
    inputContext,
    setInputContext,
    onTimelineArrow,
    onListArrow,
    userId
}) {
    const canvasRef = useRef(null);
    const theatreRef = useRef(null);
    const containerRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isPaused, setIsPaused] = useState(true);
    const [isCropMode, setIsCropMode] = useState(false);
    const [cursorStyle, setCursorStyle] = useState('pointer');
    const [localRotation, setLocalRotation] = useState(0);
    const isPausedRef = useRef(isPaused);
    const lastSpriteRef = useRef(null);
    const pendingKeyboardPositionRef = useRef(null);
    const [showExportDialog, setShowExportDialog] = useState(false);

    const resolvedAssetBaseUrl = assetBaseUrl || (ASSET_BASE + '/assets');

    const handleExportVideo = async ({ duration }) => {
        log.info(`Requesting export for scene ${sceneName} duration ${duration}s`);
        try {
            const response = await fetch(`${API_BASE}/api/export`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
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

    const {
        zoom, panX, panY,
        setZoom, reset: resetCamera, handleWheel: cameraHandleWheel, controller: cameraController
    } = useCameraController(null, sceneName ? `papeterie-camera-${sceneName}` : null);

    const cameraToolbar = useDraggable(
        `papeterie-toolbar-camera-pos-${sceneName}`,
        null,
        { constrainToParent: true }
    );
    const spriteToolbar = useDraggable(
        `papeterie-toolbar-sprite-pos-${sceneName}`,
        null,
        { constrainToParent: true }
    );

    const pan = { x: panX, y: panY };

    useEffect(() => {
        isPausedRef.current = isPaused;
    }, [isPaused]);

    useEffect(() => {
        const shouldBePaused = !isPlaying;
        if (isPaused !== shouldBePaused) {
            setIsPaused(shouldBePaused);
            if (theatreRef.current) {
                if (shouldBePaused) theatreRef.current.pause();
                else theatreRef.current.resume();
            }
        }
    }, [isPlaying, isPaused]);

    useEffect(() => {
        if (theatreRef.current) {
            let effectiveDebugMode = false;
            if (debugMode === 'on' || debugMode === true) effectiveDebugMode = true;
            else if (debugMode === 'auto') effectiveDebugMode = !!selectedSprite;
            theatreRef.current.debugMode = effectiveDebugMode;
        }
    }, [debugMode, selectedSprite]);

    useEffect(() => {
        if (theatreRef.current && layerVisibility) {
            Object.entries(layerVisibility).forEach(([name, visible]) => {
                theatreRef.current.setLayerVisibility(name, visible);
            });
        }
    }, [layerVisibility]);

    useEffect(() => {
        if (theatreRef.current) {
            theatreRef.current.selectSprite(selectedSprite, true);
        }
    }, [selectedSprite]);

    useEffect(() => {
        if (theatreRef.current && currentTime !== undefined && Math.abs(theatreRef.current.elapsedTime - currentTime) > 0.1) {
            theatreRef.current.setTime(currentTime);
        }
    }, [currentTime]);

    useEffect(() => {
        if (!canvasRef.current) return;

        if (theatreRef.current) theatreRef.current.stop();

        const theatre = new Theatre(canvasRef.current, scene, sceneName, resolvedAssetBaseUrl, 'default');
        theatre.onTelemetry = onTelemetry;
        theatre.debugMode = debugMode === 'on' || debugMode === true || (debugMode === 'auto' && !!selectedSprite);
        theatreRef.current = theatre;

        if (cameraController) cameraController.bindTheatre(theatre);

        theatre.onSpriteSelected = onSpriteSelected;
        theatre.onSpritePositionChanged = onSpritePositionChanged;
        theatre.onSpriteScaleChanged = onSpriteScaleChanged;
        theatre.onSpriteRotationChanged = onSpriteRotationChanged;
        theatre.onTimeUpdate = onTimeUpdate;

        let cancelled = false;
        const init = async () => {
            await theatre.initialize();
            if (cancelled) return;

            theatre.cameraZoom = zoom;
            theatre.cameraPanX = pan.x;
            theatre.cameraPanY = pan.y;
            theatre.selectSprite(selectedSprite, true);

            if (layerVisibility) {
                Object.entries(layerVisibility).forEach(([name, visible]) => {
                    theatre.setLayerVisibility(name, visible);
                });
            }

            if (isPausedRef.current) theatre.pause();
            theatre.start();

            const onWheel = (e) => cameraHandleWheel(e, theatre.canvas);
            theatre.canvas.addEventListener('wheel', onWheel, { passive: false });
            theatre._cleanupWheel = () => theatre.canvas.removeEventListener('wheel', onWheel);
        };

        init();

        const theatreToCleanup = theatre;
        return () => {
            cancelled = true;
            theatreToCleanup._cleanupWheel?.();
            theatreToCleanup.stop();
        };
    }, [sceneName, assetBaseUrl]);

    useEffect(() => {
        if (theatreRef.current && scene) {
            theatreRef.current.updateScene(scene);
            const pending = pendingKeyboardPositionRef.current;
            if (pending && pending.sprite === selectedSprite) {
                const layer = theatreRef.current.layersByName.get(selectedSprite);
                if (layer) {
                    // check if scene has caught up
                    if (Math.abs(layer.x_offset - pending.x_offset) < 0.1 && Math.abs(layer.y_offset - pending.y_offset) < 0.1) {
                        log.debug(`[TheatreStage] Scene caught up to pending position for ${selectedSprite}. Clearing pending ref.`);
                        pendingKeyboardPositionRef.current = null;
                    } else {
                        // Still behind, keep applying
                        layer.x_offset = pending.x_offset;
                        layer.y_offset = pending.y_offset;
                        theatreRef.current.renderFrame(0);
                    }
                }
            }
            if (layerVisibility) {
                Object.entries(layerVisibility).forEach(([name, visible]) => {
                    theatreRef.current.setLayerVisibility(name, visible);
                });
            }
        }
    }, [scene, selectedSprite, layerVisibility]);

    useEffect(() => {
        if (theatreRef.current) {
            theatreRef.current.onSpriteSelected = onSpriteSelected;
            theatreRef.current.onSpritePositionChanged = onSpritePositionChanged;
            theatreRef.current.onSpriteScaleChanged = onSpriteScaleChanged;
            theatreRef.current.onSpriteRotationChanged = onSpriteRotationChanged;
            theatreRef.current.onTimeUpdate = onTimeUpdate;
        }
    }, [onSpriteSelected, onSpritePositionChanged, onSpriteScaleChanged, onSpriteRotationChanged, onTimeUpdate]);

    useEffect(() => {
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
            setLocalRotation(loc?.rotation ?? layer.rotation ?? 0);
        }
    }, [selectedSprite, scene]);

    const recenterCameraOnSprite = useCallback((spriteName) => {
        if (!spriteName || !theatreRef.current || !canvasRef.current || !cameraController) return;
        const layer = theatreRef.current.layersByName?.get(spriteName);
        if (!layer || typeof layer.getTransform !== 'function' || typeof layer._getBaseDimensions !== 'function') return;

        const canvas = canvasRef.current;
        const transform = layer.getTransform(canvas.height, canvas.width, theatreRef.current.scroll, theatreRef.current.elapsedTime || 0);
        const spriteWorldX = (transform.base_x || 0) + (transform.x || 0);
        const spriteWorldY = (transform.base_y || 0) + (transform.y || 0);

        const baseDims = layer._getBaseDimensions(canvas.height);
        const spriteW = baseDims.width * transform.scale;
        const spriteH = baseDims.height * transform.scale;
        const spriteLeft = spriteWorldX - spriteW / 2;
        const spriteRight = spriteWorldX + spriteW / 2;
        const spriteTop = spriteWorldY - spriteH / 2;
        const spriteBottom = spriteWorldY + spriteH / 2;

        const tl = theatreRef.current.screenToWorld(0, 0);
        const br = theatreRef.current.screenToWorld(canvas.width, canvas.height);
        const viewLeft = Math.min(tl.x, br.x);
        const viewRight = Math.max(tl.x, br.x);
        const viewTop = Math.min(tl.y, br.y);
        const viewBottom = Math.max(tl.y, br.y);

        const isVerticallyVisible = !(spriteBottom < viewTop || spriteTop > viewBottom);
        const isHorizontallyVisible = !(spriteRight < viewLeft || spriteLeft > viewRight);

        if (isVerticallyVisible && isHorizontallyVisible) return;

        // If it can be visible by just moving Left/Right (already vertically in view)
        if (isVerticallyVisible) {
            const targetPanX = canvas.width / 2 - spriteWorldX;
            cameraController.setPan(targetPanX, cameraController.panY);
            return;
        }

        // Not visible or vertically off-screen: Center horizontally and ZOOM OUT
        // We keep current Pan Y as requested ("Don't center [vertically] anymore")
        const targetPanX = canvas.width / 2 - spriteWorldX;
        const currentPanY = cameraController.panY;
        const halfH = canvas.height / 2;

        // We want: viewTop <= (spriteTop - padding) AND viewBottom >= (spriteBottom + padding)
        // ViewTop = -halfH / zoom - panY + halfH
        // ViewBottom = halfH / zoom - panY + halfH
        const padding = 40;
        const targetTop = spriteTop - padding;
        const targetBottom = spriteBottom + padding;

        const denomTop = -targetTop - currentPanY + halfH;
        const denomBottom = targetBottom + currentPanY - halfH;

        let targetZoom = cameraController.zoom;
        const z1 = denomTop > 0 ? (halfH / denomTop) : Infinity;
        const z2 = denomBottom > 0 ? (halfH / denomBottom) : Infinity;

        // We only zoom OUT to fit, never zoom in automatically here to avoid jumpiness
        targetZoom = Math.min(z1, z2, cameraController.zoom);

        cameraController.setPan(targetPanX, currentPanY);
        if (targetZoom < cameraController.zoom - 0.001) {
            cameraController.setZoom(targetZoom);
        }
    }, [cameraController]);

    useEffect(() => {
        recenterCameraOnSprite(selectedSprite);
    }, [selectedSprite, recenterCameraOnSprite]);

    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current && canvasRef.current) {
                const { width, height } = containerRef.current.getBoundingClientRect();
                canvasRef.current.width = width;
                canvasRef.current.height = height;
                if (theatreRef.current && typeof theatreRef.current.renderFrame === 'function') {
                    theatreRef.current.renderFrame(0);
                }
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

        if (e.shiftKey && onAddSpriteRequested) {
            onAddSpriteRequested();
            return;
        }

        if (theatreRef.current.handleDragStart(x, y)) {
            setIsDragging(true);
            const handle = theatreRef.current.activeHandle;
            if (handle) {
                if (handle.type === 'rotate') setCursorStyle('crosshair');
                else if (handle.id === 'tl' || handle.id === 'br') setCursorStyle('nwse-resize');
                else if (handle.id === 'tr' || handle.id === 'bl') setCursorStyle('nesw-resize');
                else if (handle.id === 'mt' || handle.id === 'mb') setCursorStyle('ns-resize');
                else if (handle.id === 'ml' || handle.id === 'mr') setCursorStyle('ew-resize');
            } else setCursorStyle('grabbing');
        } else {
            const clicked = theatreRef.current.handleCanvasClick(x, y, e.shiftKey);
            if (clicked || e.shiftKey) {
                const selected = theatreRef.current.getSelectedSprite();
                const allSelected = Array.from(theatreRef.current.selectionManager.selectedSprites);
                if (onSpriteSelected) onSpriteSelected(selected, allSelected);
            } else if (!clicked) {
                if (onSpriteSelected) onSpriteSelected(null, []);
            }
        }

        // Focus canvas to blur any active inputs and ensure keyboard events are handled correctly
        if (canvasRef.current) canvasRef.current.focus();

        // Switch context to theatre
        if (setInputContext) setInputContext('vis');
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
            } else if (isOverSprite) setCursorStyle('grab');
            else setCursorStyle('default');
        }
    };

    const handleMouseUp = () => {
        if (!theatreRef.current || !isDragging) return;
        theatreRef.current.handleDragEnd();
        setIsDragging(false);
        setCursorStyle('pointer');
        pendingKeyboardPositionRef.current = null;
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

            if (e.code === 'Space') {
                e.preventDefault();
                if (onPlayPause) onPlayPause(!isPlaying);
                return;
            }

            if (!theatreRef.current || !selectedSprite) return;
            const layer = theatreRef.current.layersByName.get(selectedSprite);
            if (!layer) return;

            const isShift = e.shiftKey;
            const scaleDelta = isShift ? 0.5 : 0.1;
            let handled = false;

            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                if (inputContext === 'timeline' && onTimelineArrow) {
                    e.preventDefault();
                    onTimelineArrow(e.code, { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey });
                    return;
                }
                if (inputContext === 'list' && onListArrow) {
                    e.preventDefault();
                    onListArrow(e.code, { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey });
                    return;
                }

                e.preventDefault();
                let step = 10;
                const zoom = theatreRef.current.cameraZoom || 1;
                if (e.shiftKey) step = 50;
                else if (e.ctrlKey || e.metaKey) step = 1;

                const dist = step / zoom;
                let dx = 0, dy = 0;
                if (e.code === 'ArrowUp') dy = -1;
                if (e.code === 'ArrowDown') dy = 1;
                if (e.code === 'ArrowLeft') dx = -1;
                if (e.code === 'ArrowRight') dx = 1;


                if (dx !== 0 || dy !== 0) {
                    const tf = layer.getTransform(theatreRef.current.canvas.height, theatreRef.current.canvas.width, theatreRef.current.scroll, theatreRef.current.elapsedTime);
                    let currentRelX, currentRelY;
                    if (pendingKeyboardPositionRef.current?.sprite === selectedSprite) {
                        currentRelX = pendingKeyboardPositionRef.current.x_offset + (tf.x || 0);
                        currentRelY = pendingKeyboardPositionRef.current.y_offset + (tf.y || 0);
                    } else {
                        currentRelX = layer.x_offset + (tf.x || 0);
                        currentRelY = layer.y_offset + (tf.y || 0);
                    }
                    const nextX = currentRelX + (dx * dist);
                    const nextY = currentRelY + (dy * dist);

                    const newXOffset = nextX - (tf.x || 0);
                    const newYOffset = nextY - (tf.y || 0);

                    pendingKeyboardPositionRef.current = {
                        x_offset: newXOffset,
                        y_offset: newYOffset,
                        sprite: selectedSprite
                    };

                    // Direct Engine Update for snappiness
                    layer.x_offset = newXOffset;
                    layer.y_offset = newYOffset;
                    theatreRef.current.renderFrame(0);

                    console.log(`[Transform] ${selectedSprite} -> x:${nextX.toFixed(1)}, y:${nextY.toFixed(1)}, t:${theatreRef.current.elapsedTime.toFixed(2)}s`);

                    if (onSpritePositionChanged) onSpritePositionChanged(selectedSprite, nextX, nextY, theatreRef.current.elapsedTime);
                    recenterCameraOnSprite(selectedSprite);
                }
                handled = true;
            }

            if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
                if (inputContext && inputContext !== 'vis') return; // Only zoom/scale in theatre if focus is there (or no focus)

                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();

                const isPlus = (e.key === '+' || e.key === '=');
                if (selectedSprite) {
                    const tf = layer.getTransform(theatreRef.current.canvas.height, theatreRef.current.canvas.width, 0, theatreRef.current.elapsedTime);
                    let newScale = isPlus ? (tf.scale + scaleDelta) : (tf.scale - scaleDelta);
                    if (newScale < 0.001) newScale = 0.001;
                    if (onSpriteScaleChanged) onSpriteScaleChanged(selectedSprite, newScale, theatreRef.current.elapsedTime);
                } else {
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
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedSprite, onSpritePositionChanged, onSpriteScaleChanged, inputContext, onTimelineArrow, onListArrow, zoom, setZoom, recenterCameraOnSprite, onPlayPause, isPlaying]);

    return {
        canvasRef, theatreRef, containerRef, isDragging, isPaused, isCropMode, setIsCropMode, cursorStyle, localRotation, setLocalRotation,
        showExportDialog, setShowExportDialog, handleExportVideo, zoom, pan, setZoom, resetCamera, cameraToolbar, spriteToolbar,
        handleMouseDown, handleMouseMove, handleMouseUp
    };
}
