import React, { useEffect, useRef, useState } from 'react';
import { Theatre } from '../../../engine/Theatre';
import { Button } from '../../../ui/layout/Button';
import { useCameraController } from '../../../hooks/useCameraController';
import { useDraggable } from '../../../hooks/useDraggable';
import { ASSET_BASE } from '../../../config';
import './TheatreStage.css'; // Keeping the CSS file for now, will refactor imports if needed

export function Stage({
    scene,
    sceneName,
    assetBaseUrl,
    style,
    onTelemetry,
    debugMode = false,
    layerVisibility,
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
    toggleExpand
}) {
    const canvasRef = useRef(null);
    const theatreRef = useRef(null);
    const containerRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isPaused, setIsPaused] = useState(true);
    const [cursorStyle, setCursorStyle] = useState('pointer');
    const isPausedRef = useRef(isPaused);

    const resolvedAssetBaseUrl = assetBaseUrl || (ASSET_BASE + '/assets');

    // Camera Controller
    const {
        zoom, panX, panY,
        setZoom, reset: resetCamera, handleWheel: cameraHandleWheel, controller: cameraController
    } = useCameraController(null, sceneName ? `papeterie-camera-${sceneName}` : null);

    const pan = { x: panX, y: panY };

    // Toolbar Draggable
    const cameraToolbarRef = useRef(null);
    const { position: cameraToolbarPos, startDrag: startCameraDrag } = useDraggable(
        `papeterie-toolbar-camera-pos-${sceneName}`,
        null,
        { constrainToParent: true }
    );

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

    // Cleanup and Init Theatre
    useEffect(() => {
        if (!canvasRef.current) return;

        if (theatreRef.current) {
            theatreRef.current.stop();
        }

        const theatre = new Theatre(canvasRef.current, scene, sceneName, resolvedAssetBaseUrl, 'default');
        theatre.onTelemetry = onTelemetry;
        theatre.debugMode = debugMode === 'on' || debugMode === true || (debugMode === 'auto' && !!selectedSprite);
        theatreRef.current = theatre;

        if (cameraController) {
            cameraController.bindTheatre(theatre);
        }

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

            if (isPausedRef.current) {
                theatre.pause();
            }
            theatre.start();

            const onWheel = (e) => {
                cameraHandleWheel(e, theatre.canvas);
            };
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
    }, [sceneName, assetBaseUrl]); // Structural dependencies only

    // Dynamic Updates
    useEffect(() => {
        if (theatreRef.current && scene) {
            theatreRef.current.updateScene(scene);
            if (layerVisibility) {
                Object.entries(layerVisibility).forEach(([name, visible]) => {
                    theatreRef.current.setLayerVisibility(name, visible);
                });
            }
        }
    }, [scene, layerVisibility]);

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

    // Resize Observer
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

    // Interaction Handlers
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
            setCursorStyle('grabbing');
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
            if (handle) {
                setCursorStyle(handle.type === 'rotate' ? 'crosshair' : 'nwse-resize');
            } else {
                setCursorStyle('default');
            }
        }
    };

    const handleMouseUp = () => {
        if (!theatreRef.current) return;
        if (isDragging) {
            theatreRef.current.handleDragEnd();
            setIsDragging(false);
            setCursorStyle('pointer');
        }
    };

    return (
        <div ref={containerRef} className="theatre-stage-container" style={{ ...style, position: 'relative', overflow: 'hidden' }}>
            <canvas
                ref={canvasRef}
                className="theatre-canvas"
                style={{ cursor: cursorStyle, width: '100%', height: '100%' }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            />

            {/* Camera Toolbar */}
            <div
                ref={cameraToolbarRef}
                className="theatre-toolbar theatre-toolbar-vertical theatre-toolbar-container"
                style={{
                    top: cameraToolbarPos ? cameraToolbarPos.y : 12,
                    left: cameraToolbarPos ? cameraToolbarPos.x : undefined,
                    right: cameraToolbarPos ? undefined : 12
                }}
            >
                <div
                    className="toolbar-drag-handle"
                    onMouseDown={(e) => startCameraDrag(e, cameraToolbarRef.current, containerRef.current)}
                    title="Drag to move toolbar"
                />

                {toggleExpand && (
                    <Button
                        variant="icon"
                        active={isExpanded}
                        onClick={toggleExpand}
                        title={isExpanded ? "Collapse" : "Maximize (Zen Mode)"}
                        icon={isExpanded ? "close" : "maximize"}
                    />
                )}

                <div className="theatre-toolbar-divider theatre-toolbar-divider-v"></div>

                <div className="theatre-button-group">
                    <Button
                        variant="icon"
                        onClick={() => setZoom(zoom * 1.2)}
                        title="Zoom In"
                        icon="zoomIn"
                    />
                    <Button
                        variant="icon"
                        onClick={() => setZoom(zoom / 1.2)}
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
                </div>
            </div>
        </div>
    );
}
