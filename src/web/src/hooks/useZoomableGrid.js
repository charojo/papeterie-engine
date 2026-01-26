import { useState, useEffect } from 'react';

/**
 * A hook to manage zoom state and behavior for grid views.
 * 
 * @param {Object} options
 * @param {number} options.initialZoom - Initial zoom level in pixels
 * @param {number} options.minZoom - Minimum zoom level
 * @param {number} options.maxZoom - Maximum zoom level
 * @param {React.RefObject} options.containerRef - Ref to the scroll container
 * @param {boolean} options.enabled - Whether zoom is enabled
 */
export const useZoomableGrid = ({
    initialZoom = 250,
    minZoom = 150,
    maxZoom = 600,
    containerRef,
    enabled = true
} = {}) => {
    const [zoom, setZoom] = useState(initialZoom);

    useEffect(() => {
        const container = containerRef?.current;
        if (!enabled || !container) return;

        const handleWheel = (e) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -25 : 25;
                setZoom(z => Math.min(maxZoom, Math.max(minZoom, z + delta)));
            }
        };

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, [enabled, containerRef, minZoom, maxZoom]);

    const gridStyle = {
        gridTemplateColumns: `repeat(auto-fill, minmax(${zoom}px, 1fr))`
    };

    return {
        zoom,
        setZoom,
        gridStyle,
        minZoom,
        maxZoom
    };
};
