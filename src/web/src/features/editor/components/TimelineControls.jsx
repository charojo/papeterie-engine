import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';

export function TimelineControls({
    isPlaying,
    onPlayPause,
    zoom,
    setZoom,
    onAddSpriteRequested,
    currentTime,
    duration,
    onTimeChange
}) {
    return (
        <div className="timeline-controls flex items-center gap-4 px-4 py-1 border-b border-muted bg-surface-alt">
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onPlayPause}
                    icon={isPlaying ? 'pause' : 'play'}
                    aria-label={isPlaying ? 'Pause Scene' : 'Play Scene'}
                />
                <div className="flex items-center gap-1 text-xxs font-mono text-subtle">
                    <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={duration}
                        value={Number(currentTime.toFixed(2))}
                        onChange={(e) => onTimeChange && onTimeChange(parseFloat(e.target.value))}
                        className="timeline-scrubber w-12 bg-transparent border-none focus:ring-1 focus:ring-primary rounded px-1 text-right"
                    />
                    <span>/ {duration}s</span>
                </div>
            </div>

            <div className="flex-1" />

            <div className="flex items-center gap-2">
                <Icon name="zoomOut" size={14} className="text-subtle" />
                <input
                    type="range"
                    min="5"
                    max="100"
                    value={zoom}
                    onChange={(e) => setZoom(parseInt(e.target.value))}
                    className="timeline-zoom-slider"
                    aria-label={`Zoom: ${zoom}px/s`}
                />
                <Icon name="zoomIn" size={14} className="text-subtle" />
            </div>

            <Button
                variant="primary"
                size="sm"
                onClick={onAddSpriteRequested}
                icon="add"
                aria-label="Add Sprite to Scene"
            >
                Add Sprite
            </Button>
        </div>
    );
}
