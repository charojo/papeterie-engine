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
            style={{ width: '100%', minWidth: `${totalWidth + HEADER_WIDTH}px` }}
            onMouseDown={handleMouseDown}
        >
            <div className="timeline-header-gutter" style={{ width: `${HEADER_WIDTH}px` }} />
            <div className="timeline-ruler-content" style={{ left: `${HEADER_WIDTH}px`, width: `calc(100% - ${HEADER_WIDTH}px)`, minWidth: `${totalWidth}px` }}>
                {(() => {
                    // 1. Calculate steps based on zoom
                    // Target ~75px per major unit
                    const minPx = 75;
                    const steps = [0.1, 0.2, 0.5, 1, 2, 5, 10, 30, 60];
                    let majorStep = steps.find(s => s * zoom >= minPx) || 60;

                    // Determine minor step (subdivisions)
                    let minorStep;
                    if (majorStep === 0.1) minorStep = 0.05; // 2 ticks
                    else if (majorStep === 0.2) minorStep = 0.05; // 4 ticks
                    else if (majorStep === 0.5) minorStep = 0.1; // 5 ticks
                    else if (majorStep === 1) minorStep = 0.1; // 10 ticks (or 0.2 5 ticks)
                    else if (majorStep === 2) minorStep = 0.5; // 4 ticks
                    else if (majorStep === 5) minorStep = 1;   // 5 ticks
                    else if (majorStep === 10) minorStep = 1;  // 10 ticks
                    else if (majorStep === 30) minorStep = 5;  // 6 ticks
                    else minorStep = 10; // 6 ticks

                    // 2. Generate markers
                    const markers = [];
                    // Add buffer because duration might not align perfectly
                    const end = Math.max(duration, 200);

                    // Loop with integer iterator to avoid float accumulation errors
                    const totalTicks = Math.ceil(end / minorStep);

                    for (let i = 0; i <= totalTicks; i++) {
                        const time = i * minorStep;
                        // Check if close to major step
                        // use epsilon for float comparison
                        const isMajor = Math.abs(time % majorStep) < 0.001 || Math.abs((time % majorStep) - majorStep) < 0.001;

                        markers.push(
                            <div
                                key={`${time.toFixed(2)}`}
                                className={`timeline-marker ${isMajor ? 'major-tick' : 'minor-tick'}`}
                                style={{ left: `${time * zoom}px` }}
                            >
                                {isMajor && (
                                    <>
                                        <div className="tick-line major" />
                                        <span className="timeline-marker-label">{Number.isInteger(time) ? time : time.toFixed(1)}</span>
                                    </>
                                )}
                                {!isMajor && <div className="tick-line minor" />}
                            </div>
                        );
                    }
                    return markers;
                })()}
                {behaviorTimeOffsets.map((t, idx) => (
                    <div
                        key={`${t}-${idx}`}
                        className="timeline-behavior-marker"
                        data-testid="time-offset-marker"
                        data-time={t}
                        style={{ left: `${t * zoom}px` }}
                        /* aria-label is required for automated tests */
                        aria-label={`Keyframe at ${t.toFixed(2)}s`}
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
