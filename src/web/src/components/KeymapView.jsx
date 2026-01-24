import React, { useEffect } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

export const KeymapView = ({ onBack }) => {
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onBack();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onBack]);

    return (
        <div className="flex flex-col h-full bg-base overflow-hidden relative">
            <header className="flex justify-between items-center border-b border-muted p-5 bg-base z-10">
                <div>
                    <h1 className="m-0 text-2xl font-bold flex items-center gap-3">
                        <Icon name="keyboard" variant="roomy" color="var(--color-primary)" />
                        Keyboard Shortcuts
                    </h1>
                    <p className="text-muted m-0 mt-1">
                        A complete list of keyboard shortcuts for efficient workflow.
                    </p>
                </div>
                <Button onClick={onBack} icon="close">Close</Button>
            </header>

            <div className="flex-1 overflow-y-auto p-5 md:p-10">
                <div className="max-w-4xl mx-auto space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Selection</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <KeymapItem label="Select Sprite" keyCombo={['Click']} />
                            <KeymapItem label="Multi-Select / Toggle" keyCombo={['Shift', '+', 'Click']} />
                            <KeymapItem label="Clear Selection / Close" keyCombo={['Escape']} />
                            <KeymapItem label="Undo Action" keyCombo={['Ctrl', '+', 'Z']} />
                            <KeymapItem label="Redo Action" keyCombo={['Ctrl', '+', 'Y']} />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Movement &amp; Scale</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <KeymapItem label="Move Selected" keyCombo={['Arrows']} />
                            <KeymapItem label="Fast Move" keyCombo={['Shift', '+', 'Arrows']} />
                            <KeymapItem label="Scale Selection / Zoom" keyCombo={['+', '/', '-']} />
                            <KeymapItem label="Fast Scale" keyCombo={['Shift', '+', '+/-']} />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h4 className="text-sm font-semibold text-subtle uppercase tracking-wide px-1">Playback</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <KeymapItem label="Play / Pause Scene" keyCombo={['Space']} />
                            <KeymapItem label="Alt Behavior" keyCombo={['Alt', '+', 'Key']} />
                        </div>
                        <p className="text-xs text-muted italic opacity-80 px-1 pt-2">
                            * Space toggles scene playback globally regardless of focus (except when typing in text fields).
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const KeymapItem = ({ label, keyCombo }) => {
    return (
        <div className="p-4 bg-surface rounded-lg border border-border flex items-center justify-between shadow-sm">
            <span className="text-sm text-main font-medium">{label}</span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {keyCombo.map((k, i) => {
                    const isPlus = k === '+' || k === '/';
                    if (isPlus) {
                        return <span key={i} className="text-subtle text-xs font-medium">{k}</span>;
                    }
                    return (
                        <kbd key={i} className="text-xs font-mono bg-elevated px-2 py-1 rounded-md border border-border text-main shadow-sm min-w-[24px] text-center">
                            {k}
                        </kbd>
                    );
                })}
            </div>
        </div>
    );
};
