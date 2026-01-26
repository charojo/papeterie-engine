import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { createLogger } from '../../../utils/logger';

const log = createLogger('StageControls');

export function StageControls({
    cameraToolbar,
    containerRef,
    zoom,
    pan,
    setZoom,
    resetCamera,
    isExpanded,
    toggleExpand,
    isPaused,
    onPlayPause,
    theatreRef,
    onOpenExport: setShowExportDialog
}) {
    const { ref: cameraToolbarRef, position: cameraToolbarPos, startDrag: startCameraDrag } = cameraToolbar;

    return (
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
                        if (!isPaused) {
                            if (onPlayPause) onPlayPause();
                            else theatreRef.current?.pause();
                        }
                        if (typeof setShowExportDialog === 'function') {
                            setShowExportDialog(true);
                        } else {
                            log.error('onOpenExport is not a function', setShowExportDialog);
                        }
                    }}
                    title="Export Video"
                    icon="share"
                />
            </div>
        </div>
    );
}
