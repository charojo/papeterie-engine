import React from 'react';
import { StageControls } from './StageControls';
import { StageOverlays } from './StageOverlays';
import { ExportDialog } from './ExportDialog';
import { useTheatreStage } from '../hooks/useTheatreStage';
import './TheatreStage.css';

export function TheatreStage({
    scene,
    sceneName,
    currentTime,
    onTimeUpdate,
    onSpriteSelected,
    onSpritePositionChanged,
    onSpriteScaleChanged,
    onSpriteRotationChanged,
    onAddSpriteRequested,
    selectedSprite,
    isPlaying,
    onPlayPause,
    debugMode,
    layerVisibility,
    inputContext,
    setInputContext,
    onTimelineArrow,
    onListArrow,
    userId,
    isExpanded,
    toggleExpand,
    onSave,
    hasChanges,
    onRemoveSprite,
    onToggleSpriteVisibility,
    style = {}
}) {
    const {
        canvasRef,
        theatreRef,
        containerRef,
        isPaused,
        cursorStyle,
        showExportDialog,
        setShowExportDialog,
        handleExportVideo,
        zoom,
        pan,
        setZoom,
        resetCamera,
        cameraToolbar,
        handleMouseDown,
        handleMouseMove,
        handleMouseUp,
        spriteToolbar,
        localRotation,
        setLocalRotation,
        isCropMode,
        setIsCropMode
    } = useTheatreStage({
        scene,
        sceneName,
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
    });

    return (
        <div ref={containerRef} className="theatre-stage-container" style={{ ...style }}>
            <canvas
                ref={canvasRef}
                className="theatre-canvas"
                style={{ cursor: cursorStyle }}
                tabIndex={0}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            />

            <StageControls
                cameraToolbar={cameraToolbar}
                zoom={zoom}
                pan={pan}
                setZoom={setZoom}
                resetCamera={resetCamera}
                isPaused={isPaused}
                theatreRef={theatreRef}
                containerRef={containerRef}
                isExpanded={isExpanded}
                toggleExpand={toggleExpand}
                onPlayPause={onPlayPause}
                onOpenExport={setShowExportDialog}
            />

            <StageOverlays
                selectedSprite={selectedSprite}
                spriteToolbar={spriteToolbar}
                containerRef={containerRef}
                localRotation={localRotation}
                setLocalRotation={setLocalRotation}
                scene={scene}
                currentTime={currentTime}
                theatreRef={theatreRef}
                isCropMode={isCropMode}
                setIsCropMode={setIsCropMode}
                onSpriteRotationChanged={onSpriteRotationChanged}
                onSave={onSave}
                hasChanges={hasChanges}
                onRemoveSprite={onRemoveSprite}
                onToggleSpriteVisibility={onToggleSpriteVisibility}
                onAddBehavior={() => { }}
            />

            <ExportDialog
                isOpen={showExportDialog}
                onClose={() => setShowExportDialog(false)}
                sceneName={sceneName}
                onExport={handleExportVideo}
            />
        </div>
    );
}
