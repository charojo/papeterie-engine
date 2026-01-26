import React from 'react';

export function TimelineRuler({
    duration,
    zoom,
    currentTime,
    behaviorTimeOffsets,
    HEADER_WIDTH,
    onTimelineClick,
    isPlaying,
    onPlayPause
}) {
    const totalWidth = duration * zoom;

    const handleMouseDown = (e) => {
        if (isPlaying && onPlayPause) onPlayPause();
        onTimelineClick(e);

        const handleMouseMove = (moveEvent) => {
            onTimelineClick(moveEvent);
        };

        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    return (
        <div
            className="timeline-ruler"
            data-testid="timeline-ruler"
            style={{ width: `${totalWidth + HEADER_WIDTH}px` }}
            onMouseDown={handleMouseDown}
        >
            <div className="timeline-header-gutter" style={{ width: `${HEADER_WIDTH}px` }} />
            <div className="timeline-ruler-content" style={{ left: `${HEADER_WIDTH}px`, width: `${totalWidth}px` }}>
                {Array.from({ length: Math.ceil(duration) + 1 }).map((_, i) => (
                    <div
                        key={i}
                        className="timeline-marker"
                        style={{ left: `${i * zoom}px` }}
                    >
                        <span className="timeline-marker-label">{i}s</span>
                    </div>
                ))}
                {behaviorTimeOffsets.map((t, idx) => (
                    <div
                        key={`${t}-${idx}`}
                        className="timeline-behavior-marker"
                        data-testid="time-offset-marker"
                        data-time={t}
                        title={`Keyframe at ${t.toFixed(2)}s`}
                        style={{ left: `${t * zoom}px` }}
                    >
                        <div className="marker-triangle" />
                    </div>
                ))}

                {/* Playhead */}
                <div
                    className="timeline-playhead"
                    style={{ left: `${currentTime * zoom}px` }}
                >
                    <div className="playhead-handle" />
                    <div className="playhead-line" />
                </div>
            </div>
        </div>
    );
}
