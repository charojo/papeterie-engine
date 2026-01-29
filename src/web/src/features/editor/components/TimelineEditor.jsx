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
    onLayerUpdate,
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
        isPopupDismissed,
        setIsPopupDismissed,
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
                <div className="timeline-relative-container" style={{ minWidth: '100%', width: 'fit-content' }}>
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
                                onLayerUpdate={onLayerUpdate}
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
                        if (!hoveredItems || isPopupDismissed) return null;

                        const { scrollTop, clientHeight } = scrollInfo;
                        const RULER_HEIGHT = 28;
                        const ITEM_HEIGHT = 34; // Each lane height
                        const POPUP_MARGIN = 2; // 2px gap from edges
                        const VIEWPORT_TOP = scrollTop + POPUP_MARGIN;
                        const VIEWPORT_BOTTOM = scrollTop + clientHeight - POPUP_MARGIN;

                        let popupTop;
                        let popupHeight;

                        const allItems = hoveredItems.items;
                        const itemCount = allItems.length;

                        // Precise measurements: Header(26px) + Rows(28px) + Padding(8px) + Gap(2px)
                        const estimatedHeaderH = 26;
                        const estimatedRowH = 28;
                        const estimatedPadding = 8;
                        const popupTargetH = estimatedHeaderH + (itemCount * estimatedRowH) + estimatedPadding;

                        // MAX height should be viewport - small gaps
                        const maxPossibleH = clientHeight - (POPUP_MARGIN * 2);

                        if (itemCount <= 2) {
                            // Adaptive Centering Mode (1-2 items)
                            const laneCenterY = RULER_HEIGHT + (hoveredItems.laneIndex * ITEM_HEIGHT) + (ITEM_HEIGHT / 2);
                            const targetTop = laneCenterY - (popupTargetH / 2);

                            // Clamp logic: use the 2px viewport margins
                            popupTop = Math.max(VIEWPORT_TOP, Math.min(VIEWPORT_BOTTOM - popupTargetH, targetTop));
                            popupHeight = Math.min(popupTargetH, maxPossibleH);
                        } else {
                            // Full-Height Mode (3+ items)
                            // Centering but with viewport limit
                            const laneCenterY = RULER_HEIGHT + (hoveredItems.laneIndex * ITEM_HEIGHT) + (ITEM_HEIGHT / 2);
                            const targetTop = laneCenterY - (Math.min(popupTargetH, maxPossibleH) / 2);
                            popupTop = Math.max(VIEWPORT_TOP, Math.min(VIEWPORT_BOTTOM - 100, targetTop));
                            popupHeight = Math.min(popupTargetH, maxPossibleH, VIEWPORT_BOTTOM - popupTop);
                        }

                        const ITEM_WIDTH = 24;
                        const anchorRight = (hoveredItems.time * zoom) + (hoveredItems.itemWidth || ITEM_WIDTH) + HEADER_WIDTH;
                        const popupLeft = anchorRight;

                        return (
                            <div
                                className="timeline-overlap-popup absolute z-[500] pointer-events-none flex flex-col"
                                style={{
                                    left: `${popupLeft}px`,
                                    top: `${popupTop}px`,
                                    height: itemCount > 2 ? `${popupHeight}px` : 'auto',
                                    maxHeight: `${popupHeight}px`,
                                    minWidth: '180px',
                                    maxWidth: '450px',
                                    width: 'auto'
                                }}
                            >
                                <LayerPickerPopup
                                    title={itemCount > 1
                                        ? `Layer ${hoveredItems.z}: ${itemCount} Items`
                                        : `Layer ${hoveredItems.z}: ${allItems[0]?.sprite?.sprite_name || 'Sprite'}`
                                    }
                                    items={allItems}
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
                                        setIsPopupDismissed(true);
                                        if (item.type === 'base') {
                                            onSelectLayer(item.sprite.sprite_name);
                                        } else {
                                            // onKeyframeSelect already calls onSelectLayer internally via handleKeyframeSelect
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
