import { useState, useEffect, useRef, useMemo, useCallback } from 'react';



export function useTimelineEditor({
    layers = [],
    selectedLayer,
    selectedKeyframe,
    onTimeChange,
    forceScrollToSelection,
    inputContext
}) {
    const [zoom, setZoom] = useState(20); // pixels per second
    const containerRef = useRef(null);
    const laneRefs = useRef({});
    const skipScrollRef = useRef(false);
    const lastScrolledSelectionRef = useRef(null);
    const lastForceScrollRef = useRef(0);
    const [scrollInfo, setScrollInfo] = useState({ scrollTop: 0, clientHeight: 0 });

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleScroll = () => {
            setScrollInfo({
                scrollTop: container.scrollTop,
                clientHeight: container.clientHeight
            });
        };

        container.addEventListener('scroll', handleScroll);
        // Also capture resize to keep clientHeight accurate
        const resizeObserver = new ResizeObserver(handleScroll);
        resizeObserver.observe(container);

        handleScroll();
        return () => {
            container.removeEventListener('scroll', handleScroll);
            resizeObserver.disconnect();
        };
    }, []);

    const HEADER_WIDTH = 30;

    const { sortedZDepths, lanes } = useMemo(() => {
        const laneMap = {};
        const zSet = new Set();
        const safeLayers = Array.isArray(layers) ? layers : [];

        safeLayers.forEach(sprite => {
            // Consolidation: Find behavior at T=0 (either undefined or explicit 0) to serve as the 'base' item
            // ENGINE PARITY: Prefer the Z-depth on the initial location behavior if it exists
            const initialLocationIndex = (sprite.behaviors || []).findIndex(b =>
                b.type === 'location' && (b.time_offset === undefined || b.time_offset === 0)
            );

            let baseZ = Number(sprite.z_depth ?? 0);
            if (initialLocationIndex !== -1 && sprite.behaviors) {
                const firstZBehavior = sprite.behaviors[initialLocationIndex];
                if (firstZBehavior && firstZBehavior.z_depth !== undefined) {
                    baseZ = Number(firstZBehavior.z_depth);
                }
            }
            zSet.add(baseZ);
            if (!laneMap[baseZ]) laneMap[baseZ] = [];

            laneMap[baseZ].push({
                type: 'base',
                time: 0,
                z: baseZ,
                sprite: sprite,
                behaviorIndex: initialLocationIndex !== -1 ? initialLocationIndex : null,
                key: `${sprite.sprite_name || 'sprite'}-base`
            });

            if (sprite.behaviors) {
                sprite.behaviors.forEach((b, idx) => {
                    // Skip the initial location behavior as it's represented by the 'base' item
                    if (idx === initialLocationIndex) return;

                    const time = b.time_offset ?? 0;
                    const z = Number(b.z_depth ?? baseZ);
                    zSet.add(z);
                    if (!laneMap[z]) laneMap[z] = [];
                    laneMap[z].push({
                        type: 'behavior',
                        time,
                        z,
                        sprite: sprite,
                        behaviorIndex: idx,
                        key: `${sprite.sprite_name || 'sprite'}-b${idx}` // Removed time/z to stabilize key during movement
                    });
                });
            }
        });

        const sortedZ = Array.from(zSet).sort((a, b) => b - a);
        return { sortedZDepths: sortedZ, lanes: laneMap };
    }, [layers]);

    const behaviorTimeOffsets = useMemo(() => {
        const offsets = new Set();
        Object.values(lanes).forEach(items => {
            items.forEach(item => {
                if (item.type === 'behavior') offsets.add(item.time);
            });
        });
        return Array.from(offsets).sort((a, b) => a - b);
    }, [lanes]);

    const handleScrollIntoView = useCallback(() => {
        if (!selectedLayer && !selectedKeyframe) return;
        if (skipScrollRef.current) {
            skipScrollRef.current = false;
            return;
        }

        const selectionKey = selectedKeyframe ? `${selectedKeyframe.spriteName}-${selectedKeyframe.behaviorIndex}-${selectedKeyframe.time}` : `${selectedLayer}-base-0`;
        const forceUpdate = forceScrollToSelection !== lastForceScrollRef.current;

        if (selectionKey === lastScrolledSelectionRef.current && !forceUpdate) return;

        lastForceScrollRef.current = forceScrollToSelection;
        lastScrolledSelectionRef.current = selectionKey;

        requestAnimationFrame(() => {
            if (!containerRef.current) return;
            let targetZ = null;
            let targetTime = 0;

            if (selectedKeyframe) {
                const sprite = layers.find(l => l.sprite_name === selectedKeyframe.spriteName);
                if (sprite && sprite.behaviors && selectedKeyframe.behaviorIndex !== null) {
                    const b = sprite.behaviors[selectedKeyframe.behaviorIndex];
                    targetZ = b.z_depth !== undefined ? b.z_depth : (sprite.z_depth || 0);
                    targetTime = selectedKeyframe.time;
                }
            } else if (selectedLayer) {
                const sprite = layers.find(l => l.sprite_name === selectedLayer);
                if (sprite) targetZ = sprite.z_depth || 0;
            }

            if (targetZ !== null && laneRefs.current[targetZ]) {
                const el = laneRefs.current[targetZ];
                const container = containerRef.current;
                const rect = el.getBoundingClientRect();
                const crect = container.getBoundingClientRect();
                const scrollLeft = container.scrollLeft;
                const scrollTop = container.scrollTop;

                const targetX = targetTime * zoom + HEADER_WIDTH;
                const visibleWidth = crect.width - HEADER_WIDTH;

                // Simplified scroll logic
                if (rect.top < crect.top + 24 || rect.bottom > crect.bottom) {
                    container.scrollTop = scrollTop + (rect.top - crect.top - 50);
                }
                if (targetX < scrollLeft + HEADER_WIDTH + 50 || targetX > scrollLeft + crect.width - 50) {
                    container.scrollLeft = targetX - (visibleWidth / 2);
                }
            }
        });
    }, [selectedLayer, selectedKeyframe, layers, zoom, forceScrollToSelection]);

    useEffect(() => {
        handleScrollIntoView();
    }, [handleScrollIntoView]);

    const handleWheel = useCallback((e) => {
        if (!containerRef.current) return;
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            const delta = e.deltaY > 0 ? -2 : 2;
            setZoom(prev => {
                const next = prev + delta;
                return Math.max(5, Math.min(100, next));
            });
        }
    }, [setZoom]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, [handleWheel]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
            if (inputContext !== 'timeline') return;

            if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                const delta = (e.key === '+' || e.key === '=') ? 2 : -2;
                setZoom(prev => {
                    const next = prev + delta;
                    return Math.max(5, Math.min(100, next));
                });
            }
        };

        window.addEventListener('keydown', handleKeyDown, { capture: true });
        return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
    }, [inputContext, setZoom]);



    const handleTimelineClick = useCallback((e) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left + containerRef.current.scrollLeft - HEADER_WIDTH;
        const time = Math.max(0, x / zoom);
        onTimeChange(time);
    }, [zoom, onTimeChange]);

    const [contextMenu, setContextMenu] = useState(null);
    const [hoveredItems, setHoveredItems] = useState(null);
    const [isPopupDismissed, setIsPopupDismissed] = useState(false);
    const hoverTimerRef = useRef(null);

    const OVERLAP_POPUP_DELAY = 1000;

    const handleItemHover = useCallback((item, z, itemsInLane) => {
        if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);

        const ITEM_WIDTH = 24;
        const itemX = item.time * zoom;
        const itemRight = itemX + ITEM_WIDTH;

        // Visual overlap check: items that intersect in pixels
        const overlaps = itemsInLane.filter(i => {
            const iX = i.time * zoom;
            const iRight = iX + ITEM_WIDTH;
            return iX < itemRight && iRight > itemX;
        });

        if (overlaps.length >= 1) {
            const laneIndex = sortedZDepths.indexOf(z);
            const hasBaseToken = overlaps.some(i => i.type === 'base');

            // Find the logical anchor for the group. 
            // All items are now 24px wide.
            const newHoverState = hasBaseToken ? {
                time: 0,
                itemWidth: ITEM_WIDTH,
                laneIndex,
                z,
                items: overlaps
            } : {
                time: Math.min(...overlaps.map(i => i.time)),
                itemWidth: ITEM_WIDTH,
                laneIndex,
                z,
                items: overlaps
            };

            // Set a timer for 1 second before showing the popup
            hoverTimerRef.current = setTimeout(() => {
                setHoveredItems(newHoverState);
            }, OVERLAP_POPUP_DELAY);
        }
    }, [sortedZDepths, zoom]);

    const handleItemHoverEnd = useCallback(() => {
        if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = setTimeout(() => {
            setHoveredItems(null);
            setIsPopupDismissed(false); // Reset dismissal on exit
        }, 150);
    }, []);

    const handlePopupMouseEnter = useCallback(() => {
        if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    }, []);

    const handleContextMenu = useCallback((e, item) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({
            x: e.clientX,
            y: e.clientY,
            item
        });
    }, []);

    const closeContextMenu = useCallback(() => {
        setContextMenu(null);
    }, []);

    return {
        zoom, setZoom, containerRef, laneRefs, sortedZDepths, lanes, behaviorTimeOffsets,
        handleTimelineClick, skipScrollRef, HEADER_WIDTH,
        contextMenu, setContextMenu, handleContextMenu, closeContextMenu, handleWheel,
        hoveredItems, handleItemHover, handleItemHoverEnd, handlePopupMouseEnter,
        isPopupDismissed, setIsPopupDismissed,
        scrollInfo
    };
}
