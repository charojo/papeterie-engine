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
    undo,
    redo,
    selectedKeyframe,
    _inputContext, // 'vis' | 'timeline' | 'list'
    isPlaying,
    onPlayPause
}) {

    // Helper to calculate next/prev Z-depth jump
    const calculateNewZDepth = useCallback((spriteName, direction) => {
        const getEffectiveZ = (layer) => {
            if (layer.z_depth !== undefined) return layer.z_depth;
            const loc = (layer.behaviors || []).find(b => b.type === 'location');
            return loc?.z_depth || 0;
        };

        const sortedLayers = [...(layers || [])].sort((a, b) => getEffectiveZ(a) - getEffectiveZ(b));
        const currentLayer = sortedLayers.find(l => l.sprite_name === spriteName);
        if (!currentLayer) return null;

        const currentZ = getEffectiveZ(currentLayer);
        const occupiedZs = [...new Set(sortedLayers.map(l => getEffectiveZ(l)))].sort((a, b) => a - b);
        const zIndex = occupiedZs.indexOf(currentZ);

        if (direction === 'up') {
            if (zIndex < occupiedZs.length - 1) {
                return { z: occupiedZs[zIndex + 1], action: 'skip' };
            } else {
                return { z: currentZ + 1, action: 'create' };
            }
        } else if (direction === 'down') {
            if (zIndex > 0) {
                return { z: occupiedZs[zIndex - 1], action: 'skip' };
            } else {
                return { z: currentZ - 1, action: 'create' };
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
                    const loc = (layer.behaviors || []).find(b => b.type === 'location');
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
                const direction = key === 'ArrowUp' ? 'up' : 'down';
                const result = calculateNewZDepth(selectedImage, direction);
                if (result) {
                    onLayerUpdate(selectedImage, { z_depth: result.z });
                }
            }
        } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
            const currentLayer = (layers || []).find(l => l.sprite_name === selectedImage);
            if (currentLayer && currentLayer.behaviors) {
                const delta = key === 'ArrowRight' ? 0.1 : -0.1;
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
        }
    }, [selectedImage, layers, currentTime, setCurrentTime, sceneDuration, onLayerUpdate, onSpriteSelected, calculateNewZDepth]);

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
