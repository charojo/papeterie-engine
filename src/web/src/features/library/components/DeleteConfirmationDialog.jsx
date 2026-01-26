import React, { useState, useEffect } from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';

const DELETE_MODES = {
    scene: [
        {
            id: 'reset',
            label: 'Reset Scene',
            description: 'Deletes configuration and generated sprites. Keeps original image.',
            danger: false,
            icon: '⚡',
            dangerLevel: 1
        },
        {
            id: 'delete_scene',
            label: 'Delete Scene Only',
            description: 'Removes the scene folder. Keeps all created sprites.',
            danger: true,
            icon: '⚠️',
            dangerLevel: 2
        },
        {
            id: 'delete_all',
            label: 'Delete Scene & Sprites',
            description: 'Removes the scene and all its sprites (unless used elsewhere).',
            danger: true,
            icon: '☢️',
            dangerLevel: 3
        }
    ],
    sprite: [
        {
            id: 'reset',
            label: 'Reset Sprite',
            description: 'Deletes optimized versions and metadata. Keeps original image.',
            danger: false,
            icon: '⚡',
            dangerLevel: 1
        },
        {
            id: 'delete',
            label: 'Delete Completely',
            description: 'Permanently removes the sprite and all its files.',
            danger: true,
            icon: '☢️',
            dangerLevel: 3
        }
    ]
};

export function DeleteConfirmationDialog({ isOpen, onClose, onConfirm, type, assetName }) {
    const modes = DELETE_MODES[type] || [];
    const [selectedMode, setSelectedMode] = useState(modes[0]?.id);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleConfirm = () => {
        onConfirm(selectedMode);
        onClose();
    };

    return (
        <div className="modal-overlay">
            <div className="modal-container">
                <div className="modal-header">
                    <h3>Delete {type === 'scene' ? 'Scene' : 'Sprite'}?</h3>
                </div>

                <div className="modal-content">
                    <p className="text-muted" style={{ margin: 0 }}>
                        Choose how to handle <strong className="text-text-main">{assetName}</strong>:
                    </p>

                    <div className="flex flex-col gap-3 my-5">
                        {modes.map(mode => {
                            const intensity = mode.dangerLevel * 0.33;
                            const isSelected = selectedMode === mode.id;

                            return (
                                <label
                                    key={mode.id}
                                    className={`flex gap-3 p-3 border rounded-lg cursor-pointer transition-all duration-200 ${isSelected
                                        ? 'border-primary bg-bg-elevated'
                                        : 'border-border-muted bg-transparent hover:bg-bg-elevated'
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="deleteMode"
                                        value={mode.id}
                                        checked={isSelected}
                                        onChange={() => setSelectedMode(mode.id)}
                                        className="sr-only"
                                    />
                                    <span
                                        className="text-xl flex items-center"
                                        style={{ opacity: isSelected ? 1 : (0.4 + (intensity * 0.3)) }}
                                    >
                                        {mode.icon}
                                    </span>
                                    <div className="flex-1">
                                        <div className="font-medium text-text-main">{mode.label}</div>
                                        <div className="text-xs text-text-muted mt-0.5">
                                            {mode.description}
                                        </div>
                                    </div>
                                </label>
                            );
                        })}
                    </div>

                    {type === 'scene' && selectedMode === 'delete_all' && (
                        <div className="p-2.5 bg-bg-elevated border border-border rounded-md mb-5 text-sm text-text-muted">
                            Note: Sprites shared with other scenes will be preserved.
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button variant="primary" onClick={handleConfirm}>
                        Confirm
                    </Button>
                </div>
            </div>
        </div>
    );
}

