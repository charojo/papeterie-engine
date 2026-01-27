import React from 'react';
import { TimelineRuler } from './TimelineRuler';
import { TimelineLane } from './TimelineLane';
import { TimelineControls } from './TimelineControls';
import { Icon } from '../../../ui/typography/Icon';
import { LayerPickerPopup } from './LayerPickerPopup';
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
    forceScrollToSelection = 0,
    inputContext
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
        contextMenu,
        handleContextMenu,
        closeContextMenu,
        hoveredItems,
        handleItemHover,
        handleItemHoverEnd,
        handlePopupMouseEnter
    } = useTimelineEditor({
        layers,
        selectedLayer,
        onSelectLayer,
        selectedKeyframe,
        onKeyframeSelect,
        onTimeChange,
        currentTime,
        forceScrollToSelection,
        inputContext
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
                className="timeline-content-wrapper flex-1 overflow-auto bg-bg-base"
                data-testid="timeline-container"
                onClick={handleTimelineClick}
                aria-label="Timeline Editor"
            >
                <div className="timeline-relative-container min-h-full" style={{ minWidth: '100%', width: 'fit-content' }}>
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
                                onHover={handleItemHover}
                                onHoverEnd={handleItemHoverEnd}
                            />
                        ))}

                        {hoveredItems && (
                            <div
                                className="timeline-overlap-popup absolute z-[500] pointer-events-none"
                                style={{
                                    left: `${(hoveredItems.time * zoom) + (hoveredItems.itemWidth || 24) + HEADER_WIDTH}px`,
                                    top: `${(hoveredItems.laneIndex * 34) + 17}px`,
                                    transform: 'translateY(-50%)',
                                    width: '240px',
                                }}
                            >
                                <LayerPickerPopup
                                    title={`${hoveredItems.items.length} Overlapping items`}
                                    items={hoveredItems.items.filter((item, _, self) => {
                                        if (item.type !== 'base') return true;
                                        // Hide base item if there's any behavior for the same sprite at this same time overlap
                                        return !self.some(other =>
                                            other.type === 'behavior' &&
                                            other.sprite?.sprite_name === item.sprite?.sprite_name
                                        );
                                    })}
                                    className="pointer-events-auto"
                                    style={{
                                        width: '100%'
                                    }}
                                    isSelected={(item) => selectedKeyframe
                                        ? (selectedKeyframe.spriteName === item.sprite.sprite_name && selectedKeyframe.behaviorIndex === item.behaviorIndex)
                                        : (selectedLayer === item.sprite.sprite_name && item.type === 'base')
                                    }
                                    onSelect={(item) => {
                                        if (item.type === 'base') {
                                            onSelectLayer(item.sprite.sprite_name);
                                        } else {
                                            onKeyframeSelect(item.sprite.sprite_name, item.behaviorIndex, item.time);
                                        }
                                    }}
                                    onMouseEnter={handlePopupMouseEnter}
                                    onMouseLeave={handleItemHoverEnd}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {contextMenu && (
                <div
                    className="fixed z-[9999] bg-surface border border-border shadow-xl rounded-lg py-1 min-w-[160px] opacity-100"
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
