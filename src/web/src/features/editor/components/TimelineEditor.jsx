import React from 'react';
import { TimelineRuler } from './TimelineRuler';
import { TimelineLane } from './TimelineLane';
import { TimelineControls } from './TimelineControls';
import { Icon } from '../../../ui/typography/Icon';
import { useTimelineEditor } from '../hooks/useTimelineEditor';
import './TimelineEditor.css';

export function TimelineEditor({
    duration,
    currentTime,
    layers,
    selectedLayer,
    onSelectLayer,
    selectedKeyframe,
    onKeyframeSelect,
    onKeyframeMove,
    onKeyframeDelete,
    onTimeChange,
    onPlayPause,
    isPlaying = false,
    onAddSpriteRequested,
    layerVisibility,
    forceScrollToSelection = 0
}) {
    const {
        containerRef,
        zoom,
        setZoom,
        behaviorTimeOffsets,
        HEADER_WIDTH,
        handleTimelineClick,
        sortedZDepths,
        lanes,
        laneRefs,
        skipScrollRef,
        handleContextMenu,
        contextMenu,
        closeContextMenu,
        handleWheel
    } = useTimelineEditor({
        layers,
        selectedLayer,
        onSelectLayer,
        selectedKeyframe,
        onKeyframeSelect,
        onTimeChange,
        currentTime,
        forceScrollToSelection
    });

    return (
        <div className="timeline-editor flex flex-col h-full overflow-hidden border-t border-muted bg-surface">
            <TimelineControls
                isPlaying={isPlaying}
                onPlayPause={onPlayPause}
                zoom={zoom}
                setZoom={setZoom}
                onAddSpriteRequested={onAddSpriteRequested}
                currentTime={currentTime}
                duration={duration}
                onTimeChange={onTimeChange}
            />

            <div
                ref={containerRef}
                className="timeline-content-wrapper flex-1 overflow-auto bg-surface-alt/30"
                data-testid="timeline-container"
                onClick={handleTimelineClick}
                onWheel={handleWheel}
                aria-label="Timeline Editor"
            >
                <div className="timeline-relative-container min-h-full">
                    <TimelineRuler
                        duration={duration}
                        zoom={zoom}
                        currentTime={currentTime}
                        behaviorTimeOffsets={behaviorTimeOffsets}
                        HEADER_WIDTH={HEADER_WIDTH}

                        onTimelineClick={handleTimelineClick}
                        isPlaying={isPlaying}
                        onPlayPause={onPlayPause}
                    />

                    <div className="timeline-lanes" data-testid="timeline-tracks">
                        {sortedZDepths.map(z => (
                            <TimelineLane
                                key={z}
                                z={z}
                                items={lanes[z]}
                                zoom={zoom}
                                selectedLayer={selectedLayer}
                                selectedKeyframe={selectedKeyframe}
                                layerVisibility={layerVisibility}
                                onSelectLayer={onSelectLayer}
                                onKeyframeSelect={onKeyframeSelect}
                                onKeyframeMove={onKeyframeMove}
                                onKeyframeDelete={onKeyframeDelete}
                                laneRef={el => laneRefs.current[z] = el}
                                HEADER_WIDTH={HEADER_WIDTH}
                                skipScrollRef={skipScrollRef}
                                handleContextMenu={handleContextMenu}
                                containerRef={containerRef}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {contextMenu && (
                <div
                    className="fixed z-[9999] bg-surface-elevated border border-border shadow-xl rounded-lg py-1 min-w-[160px] animate-in fade-in zoom-in duration-200"
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                    onMouseLeave={closeContextMenu}
                >
                    <button
                        className="w-full text-left px-4 py-2 text-sm hover:bg-danger-muted text-danger transition-colors flex items-center gap-2"
                        onClick={() => {
                            if (onKeyframeDelete) onKeyframeDelete(contextMenu.item.sprite.sprite_name, contextMenu.item.behaviorIndex);
                            closeContextMenu();
                        }}
                    >
                        <Icon name="delete" size={14} />
                        Delete Keyframe
                    </button>
                    <div className="h-px bg-border my-1 mx-2" />
                    <button
                        className="w-full text-left px-4 py-2 text-sm hover:bg-surface-hover text-text-muted transition-colors"
                        onClick={closeContextMenu}
                    >
                        Cancel
                    </button>
                </div>
            )}
        </div>
    );
}
