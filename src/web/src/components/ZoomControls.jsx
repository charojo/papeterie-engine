import React from 'react';
import { Icon } from '../ui/typography/Icon';

/**
 * A reusable zoom control component with a slider and icons.
 * 
 * @param {Object} props
 * @param {number} props.zoom - Current zoom level
 * @param {Function} props.onChange - Callback when zoom changes
 * @param {number} props.min - Minimum zoom
 * @param {number} props.max - Maximum zoom
 * @param {string} props.className - Additional classes
 */
export const ZoomControls = ({
    zoom,
    onChange,
    min = 150,
    max = 600,
    className = ""
}) => {
    return (
        <div className={`flex items-center gap-2 w-32 ${className}`}>
            <Icon name="zoomOut" size={14} className="text-text-muted shrink-0" />
            <input
                type="range"
                min={min}
                max={max}
                value={zoom}
                onChange={(e) => onChange(Number(e.target.value))}
                className="w-full h-1 bg-bg-elevated rounded-lg appearance-none cursor-pointer accent-primary"
                title="Zoom"
            />
            <Icon name="zoomIn" size={14} className="text-text-muted shrink-0" />
        </div>
    );
};
