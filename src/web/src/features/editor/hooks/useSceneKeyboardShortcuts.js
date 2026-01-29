import { useEffect, useCallback } from 'react';

/**
 * Hook to manage keyboard shortcuts and navigation for the Scene Editor.
 * Restores functionality lost during component extraction.
 */
export function useSceneKeyboardShortcuts({
    selectedImage,
    currentTime,
    setCurrentTime,
    sceneDuration,
    layers,
    onLayerUpdate,
    onSpriteSelected,
    onKeyframeDelete,
    onKeyframeMove,
    undo,
    redo,
    selectedKeyframe,
    _inputContext, // 'vis' | 'timeline' | 'list'
    isPlaying,
    onPlayPause
}) {

    // Helper to calculate next/prev Z-depth jump
    const calculateNewZDepth = useCallback((spriteName, direction, behaviorIndex = null) => {
        // MATCHING useTimelineEditor.js inheritance logic exactly
        const getSpriteBaseZ = (layer) => {
            const initialLocationIndex = (layer.behaviors || []).findIndex(b =>
                b.type === 'location' && (b.time_offset === undefined || b.time_offset === 0)
            );

            // ENGINE PARITY: Prefer the Z-depth on the initial location behavior if it exists
            if (initialLocationIndex !== -1 && layer.behaviors) {
                const firstZBehavior = layer.behaviors[initialLocationIndex];
                if (firstZBehavior && firstZBehavior.z_depth !== undefined) {
                    return Number(firstZBehavior.z_depth);
                }
            }
            // Fallback to the layer's top-level z_depth
            return Number(layer.z_depth ?? 0);
        };

        const getEffectiveZ = (layer, bIndex = null) => {
            const baseZ = getSpriteBaseZ(layer);
            if (bIndex !== null && layer.behaviors?.[bIndex]) {
                const b = layer.behaviors[bIndex];
                // Check if this is the "base" behavior
                const isBaseBehavior = b.type === 'location' && (b.time_offset === undefined || b.time_offset === 0);
                if (isBaseBehavior) return baseZ;

                // Inherit from baseZ if behavior z_depth is undefined/null/empty
                const val = b.z_depth;
                if (val === undefined || val === null || val === '') return baseZ;
                return Number(val);
            }
            return baseZ;
        };

        const currentLayer = (layers || []).find(l => l.sprite_name === spriteName);
        if (!currentLayer) return null;

        const currentZ = getEffectiveZ(currentLayer, behaviorIndex);

        // Collect all occupied Z depths from all layers and their behaviors
        const allZs = new Set();
        (layers || []).forEach(l => {
            const baseZ = getSpriteBaseZ(l);
            allZs.add(baseZ);
            (l.behaviors || []).forEach((b) => {
                const isBase = b.type === 'location' && (b.time_offset === undefined || b.time_offset === 0);
                if (!isBase) {
                    const val = b.z_depth;
                    if (val !== undefined && val !== null && val !== '') {
                        allZs.add(Number(val));
                    } else {
                        // Inherited Z is already added via baseZ if it matches, 
                        // but explicitly adding it here ensures it's accounted for as an occupied entry.
                        allZs.add(baseZ);
                    }
                }
            });
        });
        const occupiedZs = [...allZs].sort((a, b) => a - b);
        const zIndex = occupiedZs.indexOf(currentZ);

        console.log(`[useSceneKeyboardShortcuts] calculateNewZDepth for ${spriteName} (behavior:${behaviorIndex}): currentZ=${currentZ}, occupiedZs=[${occupiedZs}]`);

        if (direction === 'up') {
            if (zIndex !== -1 && zIndex < occupiedZs.length - 1) {
                return { z: occupiedZs[zIndex + 1], action: 'skip' };
            } else {
                return { z: (zIndex === -1 ? currentZ : occupiedZs[occupiedZs.length - 1]) + 1, action: 'create' };
            }
        } else if (direction === 'down') {
            if (zIndex > 0) {
                return { z: occupiedZs[zIndex - 1], action: 'skip' };
            } else {
                return { z: (zIndex === -1 ? currentZ : occupiedZs[0]) - 1, action: 'create' };
            }
        }
        return null;
    }, [layers]);

    // Handle Arrows in Timeline/Canvas context
    const handleTimelineArrow = useCallback((key, modifiers) => {
        if (!selectedImage || selectedImage === 'original') {
            if (key === 'ArrowLeft') {
                setCurrentTime(Math.max(0, currentTime - 0.1));
            } else if (key === 'ArrowRight') {
                setCurrentTime(Math.min(sceneDuration, currentTime + 0.1));
            }
            return;
        }

        if (key === 'ArrowUp' || key === 'ArrowDown') {
            const isNavigation = modifiers?.shiftKey;

            if (isNavigation) {
                const getEffectiveZ = (layer) => {
                    if (layer.z_depth !== undefined) return layer.z_depth;
                    const loc = (layer.behaviors || []).find(b => b.type === 'location' && b.time_offset === undefined);
                    return loc?.z_depth || 0;
                };
                const sortedLayers = [...(layers || [])].sort((a, b) => getEffectiveZ(a) - getEffectiveZ(b));
                const sortedIndex = sortedLayers.findIndex(l => l.sprite_name === selectedImage);

                if (sortedIndex === -1 && sortedLayers.length > 0) {
                    onSpriteSelected(sortedLayers[0].sprite_name, []);
                    return;
                }

                if (key === 'ArrowUp') {
                    if (sortedIndex < sortedLayers.length - 1) {
                        onSpriteSelected(sortedLayers[sortedIndex + 1].sprite_name, []);
                    }
                } else {
                    if (sortedIndex > 0) {
                        onSpriteSelected(sortedLayers[sortedIndex - 1].sprite_name, []);
                    }
                }
            } else {
                const behaviorIndex = (selectedKeyframe?.spriteName === selectedImage) ? selectedKeyframe.behaviorIndex : null;
                const direction = key === 'ArrowUp' ? 'up' : 'down';
                const result = calculateNewZDepth(selectedImage, direction, behaviorIndex);

                console.log(`[useSceneKeyboardShortcuts] Arrow ${key} handled. sprite=${selectedImage}, behaviorIndex=${behaviorIndex}, result=`, result);

                if (result) {
                    onLayerUpdate(selectedImage, { z_depth: result.z }, behaviorIndex);
                }
            }
        } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
            const delta = key === 'ArrowRight' ? 0.1 : -0.1;

            if (selectedKeyframe && selectedKeyframe.behaviorIndex !== null) {
                // MOVE SPECIFIC KEYFRAME
                const newTime = Math.max(0, (selectedKeyframe.time || 0) + delta);
                if (onKeyframeMove) {
                    onKeyframeMove(selectedKeyframe.spriteName, selectedKeyframe.behaviorIndex, newTime, true);
                }
            } else if (selectedImage && selectedImage !== 'original') {
                // MOVE ENTIRE LAYER (SHIFT ALL BEHAVIORS)
                const currentLayer = (layers || []).find(l => l.sprite_name === selectedImage);
                if (currentLayer && currentLayer.behaviors) {
                    const newBehaviors = currentLayer.behaviors.map(b => ({
                        ...b,
                        time_offset: Math.max(0, (b.time_offset || 0) + delta)
                    }));
                    onLayerUpdate(selectedImage, { behaviors: newBehaviors });
                    setCurrentTime(Math.max(0, currentTime + delta));
                } else {
                    const delta = key === 'ArrowRight' ? 0.1 : -0.1;
                    setCurrentTime(Math.max(0, Math.min(sceneDuration, currentTime + delta)));
                }
            } else {
                const delta = key === 'ArrowRight' ? 0.1 : -0.1;
                setCurrentTime(Math.max(0, Math.min(sceneDuration, currentTime + delta)));
            }
        }
    }, [selectedImage, layers, currentTime, setCurrentTime, sceneDuration, onLayerUpdate, onSpriteSelected, calculateNewZDepth, selectedKeyframe, onKeyframeMove]);

    // Handle Arrows in List context
    const handleListArrow = useCallback((key) => {
        if (!selectedImage || selectedImage === 'original') return;

        if (key === 'ArrowUp' || key === 'ArrowDown') {
            const direction = key === 'ArrowUp' ? 'up' : 'down';
            const result = calculateNewZDepth(selectedImage, direction);
            if (result) {
                onLayerUpdate(selectedImage, { z_depth: result.z });
            }
        }
    }, [selectedImage, calculateNewZDepth, onLayerUpdate]);

    // Global listeners for Undo, Redo, Delete, Escape
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

            // Undo / Redo
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'z') {
                    e.preventDefault();
                    if (e.shiftKey) redo?.();
                    else undo?.();
                } else if (e.key === 'y') {
                    e.preventDefault();
                    redo?.();
                }
            }

            // Escape to clear selection
            if (e.key === 'Escape') {
                onSpriteSelected(null, []);
            }

            // Delete keyframe
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedKeyframe?.spriteName && selectedKeyframe.behaviorIndex !== null) {
                    e.preventDefault();
                    onKeyframeDelete(selectedKeyframe.spriteName, selectedKeyframe.behaviorIndex);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo, selectedKeyframe, onSpriteSelected, onKeyframeDelete, isPlaying, onPlayPause]);

    return {
        handleTimelineArrow,
        handleListArrow
    };
}
