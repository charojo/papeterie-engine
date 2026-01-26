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
                                className="timeline-overlap-popup absolute z-[500] bg-surface-elevated border border-border shadow-2xl rounded-lg p-1 animate-in fade-in slide-in-from-left-2 duration-150 flex flex-col"
                                style={{
                                    left: `${(hoveredItems.time * zoom) + hoveredItems.itemWidth + HEADER_WIDTH}px`,
                                    top: '0',
                                    bottom: '0',
                                    height: 'auto',
                                    maxHeight: '100%',
                                    width: '180px',
                                    marginTop: '0',
                                    // Centering logic: we use top/bottom 0 but then inside we'll center the content
                                    pointerEvents: 'none' // Let clicks pass if not on button
                                }}
                            >
                                <div
                                    className="flex flex-col bg-surface-elevated border border-border shadow-2xl rounded-lg p-1 pointer-events-auto"
                                    style={{
                                        position: 'absolute',
                                        top: `${(hoveredItems.laneIndex * 34) + 17}px`,
                                        transform: 'translateY(-50%)',
                                        width: '100%',
                                        maxHeight: '100%',
                                        display: 'flex',
                                        flexDirection: 'column'
                                    }}
                                    onMouseEnter={handlePopupMouseEnter}
                                    onMouseLeave={handleItemHoverEnd}
                                >
                                    <div className="text-[10px] uppercase tracking-wider text-muted font-bold mb-1 px-2 py-1 border-b border-border/50 bg-surface rounded-t">
                                        {hoveredItems.items.length} Overlapping items
                                    </div>
                                    <div className="flex flex-col gap-0.5 overflow-y-auto custom-scrollbar">
                                        {hoveredItems.items.map(item => {
                                            const isSelected = selectedKeyframe
                                                ? (selectedKeyframe.spriteName === item.sprite.sprite_name && selectedKeyframe.behaviorIndex === item.behaviorIndex)
                                                : (selectedLayer === item.sprite.sprite_name && item.type === 'base');

                                            return (
                                                <button
                                                    key={item.key}
                                                    className={`flex items-center gap-2 px-2 py-1.5 text-xs rounded transition-colors w-full text-left
                                                        ${isSelected ? 'bg-primary text-primary-contrast font-medium' : 'hover:bg-surface-hover text-text-main'}
                                                    `}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (item.type === 'base') {
                                                            onSelectLayer(item.sprite.sprite_name);
                                                        } else {
                                                            onKeyframeSelect(item.sprite.sprite_name, item.behaviorIndex, item.time);
                                                        }
                                                    }}
                                                >
                                                    <div className="w-4 h-4 flex-shrink-0 flex items-center justify-center">
                                                        <Icon name={item.type === 'base' ? 'image' : 'behavior'} size={14} />
                                                    </div>
                                                    <span className="truncate flex-1">{item.sprite.sprite_name}</span>
                                                    {item.type !== 'base' && <span className="text-[10px] opacity-60 ml-auto font-mono">[{item.behaviorIndex}]</span>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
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
