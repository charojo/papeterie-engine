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
        handlePopupMouseEnter,
        scrollInfo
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
                    </div>

                    {(() => {
                        if (!hoveredItems) return null;

                        const { scrollTop, clientHeight } = scrollInfo;
                        const RULER_HEIGHT = 28;
                        const ITEM_HEIGHT = 34; // Each lane height
                        const VISIBLE_TOP = scrollTop + RULER_HEIGHT;
                        const VIEWPORT_BOTTOM = scrollTop + clientHeight;

                        let popupTop;
                        let popupHeight;

                        if (hoveredItems.items.length <= 2) {
                            // Adaptive Centering Mode (1-2 items)
                            // Standard popup height for 1-2 items + title header
                            const estimatedHeaderH = 26;
                            const estimatedRowH = 28;
                            const estimatedTotalH = estimatedHeaderH + (hoveredItems.items.length * estimatedRowH) + 12; // padding/gap

                            // laneCenterY relative to timeline-relative-container (includes ruler)
                            const laneCenterY = RULER_HEIGHT + (hoveredItems.laneIndex * ITEM_HEIGHT) + (ITEM_HEIGHT / 2);

                            // Calculate target top to be centered
                            const targetTop = laneCenterY - (estimatedTotalH / 2);

                            // Clamp logic: never above ruler, never below viewport bottom
                            popupTop = Math.max(VISIBLE_TOP, Math.min(VIEWPORT_BOTTOM - estimatedTotalH - 4, targetTop));
                            popupHeight = estimatedTotalH;
                        } else {
                            // Full-Height Mode (3+ items)
                            // Start exactly below the sticky ruler and fill to bottom
                            popupTop = VISIBLE_TOP;
                            popupHeight = Math.max(100, VIEWPORT_BOTTOM - popupTop - 4); // 4px bottom margin
                        }

                        const ITEM_WIDTH = 24;
                        const anchorRight = (hoveredItems.time * zoom) + (hoveredItems.itemWidth || ITEM_WIDTH) + HEADER_WIDTH;
                        const popupLeft = anchorRight;

                        // RESTORED DEBUG LOGS
                        console.log(`[Timeline Popup Debug]
  RulerEndH: ${RULER_HEIGHT}
  PopupStartH: ${popupTop.toFixed(1)}
  ThumbRightX: ${anchorRight.toFixed(1)}
  PopupLeftX: ${popupLeft.toFixed(1)}
  ScrollTop: ${scrollTop.toFixed(1)}
  VisibleTop: ${VISIBLE_TOP.toFixed(1)}
  ItemsCount: ${hoveredItems.items.length}`);

                        return (
                            <div
                                className="timeline-overlap-popup absolute z-[500] pointer-events-none flex flex-col"
                                style={{
                                    left: `${popupLeft}px`,
                                    top: `${popupTop}px`,
                                    height: hoveredItems.items.length > 2 ? `${popupHeight}px` : 'auto',
                                    maxHeight: `${popupHeight}px`,
                                    minWidth: '160px',
                                    maxWidth: '400px',
                                    width: 'auto'
                                }}
                            >
                                <LayerPickerPopup
                                    title={`Layer ${hoveredItems.z}: ${hoveredItems.items.length} Sprites`}
                                    items={hoveredItems.items.filter((item, _, self) => {
                                        if (item.type !== 'base') return true;
                                        // Hide base item if there's any behavior for the same sprite at this same time overlap
                                        return !self.some(other =>
                                            other.type === 'behavior' &&
                                            other.sprite?.sprite_name === item.sprite?.sprite_name
                                        );
                                    })}
                                    className="pointer-events-auto flex-1 min-h-0"
                                    style={{
                                        width: '100%',
                                        height: '100%'
                                    }}
                                    isSelected={(item) => selectedKeyframe
                                        ? (selectedKeyframe.spriteName === item.sprite.sprite_name && selectedKeyframe.behaviorIndex === item.behaviorIndex)
                                        : (selectedLayer === item.sprite.sprite_name && item.type === 'base')
                                    }
                                    onSelect={(item) => {
                                        // Always run the core sprite selection logic
                                        onSelectLayer(item.sprite.sprite_name);

                                        if (item.type !== 'base') {
                                            // Then focus the behavior if applicable
                                            onKeyframeSelect(item.sprite.sprite_name, item.behaviorIndex, item.time);
                                        }
                                    }}
                                    onMouseEnter={handlePopupMouseEnter}
                                    onMouseLeave={handleItemHoverEnd}
                                />
                            </div>
                        );
                    })()}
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
