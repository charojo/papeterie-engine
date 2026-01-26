import React from 'react';
import { Icon } from '../../../ui/typography/Icon';

export function TimelineLane({
    z,
    items,
    zoom,
    selectedLayer,
    selectedKeyframe,
    layerVisibility,
    onSelectLayer,
    onKeyframeSelect,
    onKeyframeMove,

    laneRef,
    HEADER_WIDTH,
    skipScrollRef,
    handleContextMenu,
    containerRef,

    onHover,
    onHoverEnd,
}) {
    const [isHeaderHovered, setIsHeaderHovered] = React.useState(false);

    const hiddenItems = React.useMemo(() => {
        if (!items) return [];
        // Get unique sprite names that are hidden in this lane
        const seen = new Set();
        return items.filter(item => {
            const isVisible = layerVisibility ? layerVisibility[item.sprite.sprite_name] !== false : true;
            if (!isVisible && !seen.has(item.sprite.sprite_name)) {
                seen.add(item.sprite.sprite_name);
                return true;
            }
            return false;
        });
    }, [items, layerVisibility]);

    const handleItemMouseDown = (e, item) => {
        if (e.button !== 0) return; // Only left click
        e.stopPropagation();
        e.preventDefault();

        const startX = e.clientX;
        const startY = e.clientY;
        const initialTime = item.time;
        const container = containerRef?.current;


        const handleMouseMove = (moveEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;

            // Horizontal drag (time)
            const timeDelta = dx / zoom;
            let nextTime = initialTime + timeDelta;
            nextTime = Math.max(0, Math.round(nextTime * 10) / 10); // Snap to 0.1s

            // Auto-scroll
            if (container) {
                const rect = container.getBoundingClientRect();
                const edgeThreshold = 30;
                if (moveEvent.clientY <= rect.top + edgeThreshold) {
                    container.scrollTop -= 15;
                } else if (moveEvent.clientY >= rect.bottom - edgeThreshold) {
                    container.scrollTop += 15;
                }

                if (moveEvent.clientX <= rect.left + HEADER_WIDTH + edgeThreshold) {
                    container.scrollLeft -= 15;
                } else if (moveEvent.clientX >= rect.right - edgeThreshold) {
                    container.scrollLeft += 15;
                }
            }

            if (onKeyframeMove) {
                onKeyframeMove(item.sprite.sprite_name, item.behaviorIndex, nextTime, false, dy);
            }
        };

        const handleMouseUp = (upEvent) => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);

            const dx = upEvent.clientX - startX;
            const dy = upEvent.clientY - startY;
            const timeDelta = dx / zoom;
            let nextTime = initialTime + timeDelta;
            nextTime = Math.max(0, Math.round(nextTime * 10) / 10);

            if (onKeyframeMove) {
                onKeyframeMove(item.sprite.sprite_name, item.behaviorIndex, nextTime, true, dy);
            }
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    };

    const handleItemMouseEnter = (item) => {
        if (onHover) onHover(item, z, items);
    };

    const handleItemMouseLeave = () => {
        if (onHoverEnd) onHoverEnd();
    };

    return (
        <div
            ref={laneRef}
            className="timeline-lane"
            style={{ width: '100%' }}
        >
            <div
                className="timeline-lane-header relative group"
                style={{ width: `${HEADER_WIDTH}px`, zIndex: isHeaderHovered ? 100 : 'auto' }}
                onMouseEnter={() => setIsHeaderHovered(true)}
                onMouseLeave={() => setIsHeaderHovered(false)}
            >
                <span className="z-depth-label">{z}</span>
                {isHeaderHovered && hiddenItems.length > 0 && (
                    <div className="absolute left-full top-0 z-[200] bg-surface-elevated border border-border shadow-xl rounded-md p-2 min-w-[120px] ml-1">
                        <div className="text-[10px] uppercase tracking-wider text-muted font-bold mb-1 px-1">Hidden Sprites</div>
                        {hiddenItems.map(item => (
                            <button
                                key={item.sprite.sprite_name}
                                className="w-full text-left px-2 py-1 text-xs hover:bg-primary-subtle hover:text-primary rounded transition-colors truncate"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectLayer(item.sprite.sprite_name);
                                }}
                            >
                                {item.sprite.sprite_name}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <div className="timeline-lane-content" style={{ paddingLeft: `${HEADER_WIDTH}px` }}>
                {items.map(item => {
                    const isSelected = selectedKeyframe
                        ? (selectedKeyframe.spriteName === item.sprite.sprite_name && selectedKeyframe.behaviorIndex === item.behaviorIndex)
                        : (selectedLayer === item.sprite.sprite_name && item.type === 'base');

                    const isVisible = layerVisibility ? layerVisibility[item.sprite.sprite_name] !== false : true;

                    // Improved asset base logic to match SpriteListEditor
                    const assetBase = window.API_BASE ? window.API_BASE.replace('/api', '/assets') : `${window.location.protocol}//${window.location.hostname}:8000/assets`;
                    const thumbnailSrc = item.sprite.image_url
                        ? `${assetBase}${item.sprite.image_url}`
                        : `${assetBase}/users/default/sprites/${item.sprite.sprite_name}/${item.sprite.sprite_name}.png`;

                    return (
                        <div
                            key={item.key}
                            className={`timeline-item ${item.type} ${isSelected ? 'selected' : ''} ${!isVisible ? 'hidden' : ''}`}
                            style={{ left: `${item.time * zoom}px` }}
                            onClick={(e) => {
                                e.stopPropagation();
                                skipScrollRef.current = true;
                                if (item.type === 'base') {
                                    onSelectLayer(item.sprite.sprite_name);
                                } else {
                                    onKeyframeSelect(item.sprite.sprite_name, item.behaviorIndex, item.time);
                                }
                            }}
                            onMouseDown={(e) => handleItemMouseDown(e, item)}
                            onContextMenu={(e) => handleContextMenu(e, item)}
                            onMouseEnter={() => handleItemMouseEnter(item)}
                            onMouseLeave={handleItemMouseLeave}
                            title={item.type === 'base'
                                ? `Base: ${item.sprite.sprite_name} (Z:${z})`
                                : `Behavior: ${item.sprite.sprite_name} | Type:${item.type} | Index:${item.behaviorIndex} | Time:${item.time}s`}
                        >
                            <img
                                src={thumbnailSrc}
                                className="w-full h-full object-contain pointer-events-none"
                                alt={item.sprite.sprite_name}
                                draggable={false}
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                }}
                            />
                            {item.type !== 'base' && (
                                <div className="item-icon-overlay absolute bottom-0 right-0 w-1/4 h-1/4 bg-surface/80 rounded-tl flex items-center justify-center border-l border-t border-border/50">
                                    <Icon name="behavior" size={8} />
                                </div>
                            )}
                            <div className="item-icon fallback-icon" style={{ display: 'none' }}>
                                <Icon name={item.type === 'base' ? 'image' : 'behavior'} size={12} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
