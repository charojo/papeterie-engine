import React from 'react';
import { TheatreStage } from '../../editor/components/TheatreStage';
import { TimelineEditor } from '../../editor/components/TimelineEditor';
import { ASSET_BASE } from '../../../config';

export function SceneMainContent({
    asset,
    currentTime,
    setCurrentTime,
    isPlaying,
    setIsPlaying,
    handleTelemetry,
    debugOverlayMode,
    layerVisibility,
    isExpanded,
    toggleExpand,
    handleSpriteRotationChanged,
    handleSpritePositionChanged,
    handleSpriteSelectedWithTimelineSync,
    setShowSpriteLibrary,
    selectedImage,
    inputContext,
    handleTimelineArrow,
    handleListArrow,
    theatreTimelineContainerRef,
    theatreResizable,
    startTheatreResize,
    handleTheatreResizeDoubleClick,
    handleKeyframeSelect,
    handleKeyframeMove,
    handleKeyframeDelete,
    handleLayerUpdate,
    selectedKeyframe,
    setInputContext,
    userId
}) {
    const layers = React.useMemo(() => asset?.config?.layers || [], [asset?.config]);

    if (!asset) return <div className="p-8 text-center text-muted">Loading asset...</div>;

    const { ratio: theatreRatio = 0.65, isResizing: isTheatreResizing = false } = theatreResizable || {};

    return (
        <div ref={theatreTimelineContainerRef} className="scene-detail-visual-wrapper" data-testid="scene-detail-view">
            <div
                className="scene-detail-theatre-container"
                style={{ flex: `1 1 ${theatreRatio * 100}%` }}
                onMouseEnter={() => setInputContext('vis')}
            >
                <TheatreStage
                    style={{ flex: 1 }}
                    scene={asset.config}
                    sceneName={asset.name}
                    currentTime={currentTime}
                    onTimeUpdate={setCurrentTime}
                    onTelemetry={handleTelemetry}
                    debugMode={debugOverlayMode}
                    isPlaying={isPlaying}
                    layerVisibility={layerVisibility}
                    assetBaseUrl={ASSET_BASE + '/assets'}
                    isExpanded={isExpanded}
                    toggleExpand={toggleExpand}
                    onSpriteRotationChanged={handleSpriteRotationChanged}
                    onSpritePositionChanged={handleSpritePositionChanged}
                    onSpriteSelected={handleSpriteSelectedWithTimelineSync}
                    onAddSpriteRequested={() => setShowSpriteLibrary(true)}
                    selectedSprite={selectedImage !== 'original' ? selectedImage : null}
                    inputContext={inputContext}
                    setInputContext={setInputContext}
                    onTimelineArrow={handleTimelineArrow}
                    onListArrow={handleListArrow}
                    onPlayPause={setIsPlaying}
                    userId={userId}
                />
            </div>

            <div
                className={`resize-handle resize-handle-v ${isTheatreResizing ? 'active' : ''}`}
                onMouseDown={(e) => startTheatreResize(e, theatreTimelineContainerRef.current)}
                onDoubleClick={handleTheatreResizeDoubleClick}
                title="Drag to resize theatre vs timeline"
            />

            <div
                className="scene-detail-timeline-wrapper"
                style={{ flex: `1 1 ${(1 - theatreRatio) * 100}%` }}
                onMouseEnter={() => setInputContext('timeline')}
                onMouseLeave={() => setInputContext('vis')}
            >
                <TimelineEditor
                    duration={30} // SCENE_DURATION
                    currentTime={currentTime}
                    layers={layers}
                    selectedLayer={selectedImage}
                    selectedKeyframe={selectedKeyframe}
                    onTimeChange={setCurrentTime}
                    layerVisibility={layerVisibility}
                    onKeyframeSelect={handleKeyframeSelect}
                    onKeyframeMove={handleKeyframeMove}
                    onKeyframeDelete={handleKeyframeDelete}
                    onLayerUpdate={handleLayerUpdate}
                    onSelectLayer={handleSpriteSelectedWithTimelineSync}
                    onPlayPause={() => setIsPlaying(!isPlaying)}
                    isPlaying={isPlaying}
                    onAddSpriteRequested={() => setShowSpriteLibrary(true)}
                    inputContext={inputContext}
                />
            </div>
        </div>
    );
}
