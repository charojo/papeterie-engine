import React, { useRef } from 'react';
import { StandardViewLayout } from '../../../components/StandardViewLayout';
import { useZoomableGrid } from '../../../hooks/useZoomableGrid';
import { ZoomControls } from '../../../components/ZoomControls';

export const KeymapView = ({ onBack }) => {
    const scrollContainerRef = useRef(null);
    const { zoom, setZoom, gridStyle, minZoom, maxZoom } = useZoomableGrid({
        initialZoom: 350,
        containerRef: scrollContainerRef
    });

    const headerActions = (
        <ZoomControls
            zoom={zoom}
            onChange={setZoom}
            min={minZoom}
            max={maxZoom}
        />
    );

    return (
        <StandardViewLayout
            title="Keyboard Shortcuts"
            description="A complete list of keyboard shortcuts for efficient workflow."
            icon="keyboard"
            onClose={onBack}
            actions={headerActions}
            contentRef={scrollContainerRef}
        >
            <div className="space-y-6">
                <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Selection &amp; Editing</h4>
                    <div className="grid gap-4" style={gridStyle}>
                        <KeymapItem label="Select Sprite" keyCombo={['Click']} />
                        <KeymapItem label="Multi-Select" keyCombo={['Shift', '+', 'Click']} />
                        <KeymapItem label="Undo / Redo" keyCombo={['Ctrl', '+', 'Z / Y']} />
                        <KeymapItem label="Delete Selection" keyCombo={['Del', '/', 'Bksp']} />
                        <KeymapItem label="Clear / Close" keyCombo={['Escape']} />
                    </div>
                </div>

                <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Movement &amp; Scale</h4>
                    <div className="grid gap-4" style={gridStyle}>
                        <KeymapItem label="Move Sprite" keyCombo={['Arrows']} />
                        <KeymapItem label="Fast Move" keyCombo={['Shift', '+', 'Arrows']} />
                        <KeymapItem label="Precision Move" keyCombo={['Ctrl', '+', 'Arrows']} />
                        <KeymapItem label="Scale / Zoom" keyCombo={['+', '/', '-']} />
                        <KeymapItem label="Fast Scale" keyCombo={['Shift', '+', '+/-']} />
                    </div>
                </div>

                <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Timeline &amp; Layers (Hover)</h4>
                    <div className="grid gap-4" style={gridStyle}>
                        <KeymapItem label="Scrub Time" keyCombo={['Left', '/', 'Right']} />
                        <KeymapItem label="Shift Keyframe" keyCombo={['Left', '/', 'Right']} />
                        <KeymapItem label="Reorder Layer" keyCombo={['Up', '/', 'Down']} />
                        <KeymapItem label="Next / Prev Layer" keyCombo={['Shift', '+', 'Up/Down']} />
                    </div>
                </div>

                <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Playback</h4>
                    <div className="grid gap-4" style={gridStyle}>
                        <KeymapItem label="Play / Pause Scene" keyCombo={['Space']} />
                        <KeymapItem label="Alt Behavior" keyCombo={['Alt', '+', 'Key']} />
                    </div>
                    <p className="text-xs text-muted italic opacity-80 px-1 pt-2">
                        * Space toggles scene playback globally regardless of focus (except in text fields).
                        <br />
                        * Timeline shortcuts apply when hovering over the timeline or list view.
                    </p>
                </div>
            </div>
        </StandardViewLayout>
    );
};

const KeymapItem = ({ label, keyCombo }) => {
    return (
        <div className="p-4 bg-elevated rounded-lg border border-border flex items-center justify-between shadow-sm">
            <span className="text-sm text-main font-medium">{label}</span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {keyCombo.map((k, i) => {
                    // A '+' is a connector ONLY if it's between other keys in a multi-key shortcut
                    const isConnectorPlus = k === '+' && i > 0 && i < keyCombo.length - 1;
                    const isSlash = k === '/';
                    const isSeparator = isConnectorPlus || isSlash;

                    if (isSeparator) {
                        return (
                            <span key={i} className="text-muted text-xs font-bold px-0.5">
                                {k}
                            </span>
                        );
                    }
                    return (
                        <kbd key={i} className="text-[10px] font-mono bg-base px-2 py-1 rounded-md border border-border text-main shadow-sm min-w-[24px] text-center">
                            {k}
                        </kbd>
                    );
                })}
            </div>
        </div>
    );
};
