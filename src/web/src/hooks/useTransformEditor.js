import { useCallback, useTransition, useRef } from 'react';
import { toast } from 'sonner';
import { API_BASE } from '../config';
import { UpdateConfigCommand } from '../utils/Commands';

/**
 * Hook for handling sprite transform changes (position, scale, rotation).
 * 
 * Extracted from useAssetController as part of Phase 3 refactoring.
 * 
 * @param {object} asset - Scene asset with config property
 * @param {Function} refresh - Callback to refresh asset data
 * @returns {object} Transform handlers
 */
export function useTransformEditor(asset, refresh, executeCommand, updateAssetLocal) {
    const [isPending, startTransition] = useTransition();
    const saveTimeoutRefs = useRef({
        position: null,
        rotation: null,
        scale: null
    });
    const configRef = useRef(asset.config);
    configRef.current = asset.config;

    // Helper to clear specific timeout
    const clearSaveTimeout = (type) => {
        if (saveTimeoutRefs.current[type]) {
            clearTimeout(saveTimeoutRefs.current[type]);
            saveTimeoutRefs.current[type] = null;
        }
    };

    const handleSpritePositionChanged = useCallback(async (spriteName, x, y, time, _options) => {
        if (!asset.config) return;

        // Determine if this is a base position update (time at or near 0) or a keyframe
        const isBasePosition = time < 0.1;

        // Helper: check if behavior is a base position (undefined or 0 time_offset)
        const isBaseLocationBehavior = (b) =>
            b.type === 'location' && (b.time_offset === undefined || b.time_offset === 0);




        // Optimistic Update
        if (updateAssetLocal) {
            const updatedLayers = (asset.config?.layers || []).map(l => {
                if (l.sprite_name !== spriteName) return l;

                const behaviors = l.behaviors || [];
                let nextBehaviors;

                if (isBasePosition) {
                    const baseIdx = behaviors.findIndex(isBaseLocationBehavior);
                    const baseBehavior = {
                        type: 'location',
                        x: Math.round(x),
                        y: Math.round(y),
                        interpolate: true,
                        enabled: true
                    };
                    if (baseIdx >= 0) {
                        nextBehaviors = [...behaviors];
                        const existing = { ...nextBehaviors[baseIdx] };
                        delete existing.time_offset;
                        nextBehaviors[baseIdx] = { ...existing, ...baseBehavior };
                    } else {
                        nextBehaviors = [baseBehavior, ...behaviors];
                    }
                } else {
                    const kfIdx = behaviors.findIndex(
                        b => b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.5
                    );
                    const keyframeBehavior = {
                        type: 'location',
                        x: Math.round(x),
                        y: Math.round(y),
                        time_offset: parseFloat(time.toFixed(2)),
                        interpolate: true,
                        enabled: true
                    };
                    nextBehaviors = [...behaviors];
                    if (kfIdx >= 0) {
                        nextBehaviors[kfIdx] = { ...nextBehaviors[kfIdx], ...keyframeBehavior };
                    } else {
                        nextBehaviors.push(keyframeBehavior);
                        nextBehaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                    }
                }
                return { ...l, behaviors: nextBehaviors };
            });

            updateAssetLocal('scene', asset.name, { ...asset.config, layers: updatedLayers }, {
                x: Math.round(x),
                y: Math.round(y),
                t: time.toFixed(2),
                layer: spriteName
            });
        }

        // Debounced Persistent Save
        clearSaveTimeout('position');
        saveTimeoutRefs.current.position = setTimeout(() => {
            startTransition(async () => {
                try {
                    // Always read the LATEST config from the ref when the debounce fires
                    // to ensure we aren't saving stale state captured when the move started
                    const currentConfig = configRef.current;
                    if (!currentConfig) return;

                    const updatedConfig = JSON.parse(JSON.stringify(currentConfig));
                    const layer = (updatedConfig.layers || []).find(l => l.sprite_name === spriteName);

                    if (!layer) {
                        toast.error(`Layer ${spriteName} not found`);
                        return;
                    }

                    if (!layer.behaviors) layer.behaviors = [];

                    // Logic matches the optimistic update but uses the latest state
                    if (isBasePosition) {
                        const baseIdx = layer.behaviors.findIndex(isBaseLocationBehavior);
                        const baseBehavior = {
                            type: 'location',
                            x: Math.round(x),
                            y: Math.round(y),
                            interpolate: true,
                            enabled: true
                        };
                        if (baseIdx >= 0) {
                            const existing = layer.behaviors[baseIdx];
                            delete existing.time_offset;
                            layer.behaviors[baseIdx] = { ...existing, ...baseBehavior };
                        } else {
                            layer.behaviors.unshift(baseBehavior);
                        }
                    } else {
                        const kfIdx = layer.behaviors.findIndex(
                            b => b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.5
                        );
                        const keyframeBehavior = {
                            type: 'location',
                            x: Math.round(x),
                            y: Math.round(y),
                            time_offset: parseFloat(time.toFixed(2)),
                            interpolate: true,
                            enabled: true
                        };
                        if (kfIdx >= 0) {
                            layer.behaviors[kfIdx] = { ...layer.behaviors[kfIdx], ...keyframeBehavior };
                        } else {
                            layer.behaviors.push(keyframeBehavior);
                            layer.behaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                        }
                    }

                    if (executeCommand) {
                        const command = new UpdateConfigCommand(
                            'scene',
                            asset.name,
                            currentConfig,
                            updatedConfig,
                            null, // Don't refresh on coordinate changes to avoid jump-back
                            `Updated position for ${spriteName} at ${time.toFixed(1)}s`
                        );
                        await executeCommand(command);

                        console.log(`[Transform] ${spriteName} -> x:${Math.round(x)}, y:${Math.round(y)}, t:${time.toFixed(2)}s (Mouse)`);
                    } else {
                        const res = await fetch(`${API_BASE}/scenes/${encodeURIComponent(asset.name)}/config`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updatedConfig)
                        });

                        if (!res.ok) throw new Error(await res.text());
                        toast.success(`Updated position for ${spriteName} at ${time.toFixed(1)}s`);
                        await refresh();
                    }
                } catch (e) {
                    console.error('Failed to update position (debounced):', e);
                    toast.error(e.message);
                    if (refresh) await refresh();
                }
            });
        }, 500); // 500ms debounce for position moves
    }, [asset.config, asset.name, refresh, executeCommand, updateAssetLocal]);

    const handleSpriteRotationChanged = useCallback(async (spriteName, degrees, time = 0) => {
        if (!asset.config) return;

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedLayers = (asset.config?.layers || []).map(l => {
                if (l.sprite_name !== spriteName) return l;

                const behaviors = l.behaviors || [];
                let nextBehaviors = [...behaviors];

                if (time > 0.1) {
                    let matchesFound = false;
                    nextBehaviors = behaviors.map(b => {
                        if (b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.2) {
                            matchesFound = true;
                            return { ...b, rotation: degrees };
                        }
                        return b;
                    });

                    if (!matchesFound) {
                        nextBehaviors.push({
                            type: 'location',
                            rotation: degrees,
                            time_offset: parseFloat(time.toFixed(2)),
                            interpolate: true,
                            enabled: true
                        });
                        nextBehaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                    }
                    return { ...l, behaviors: nextBehaviors };
                } else {
                    const baseIdx = behaviors.findIndex(b => b.type === 'location' && b.time_offset === undefined);
                    if (baseIdx >= 0) {
                        nextBehaviors[baseIdx] = { ...nextBehaviors[baseIdx], rotation: degrees };
                        return { ...l, behaviors: nextBehaviors };
                    } else {
                        return { ...l, rotation: degrees };
                    }
                }
            });
            updateAssetLocal('scene', asset.name, { ...asset.config, layers: updatedLayers }, {
                rotation: degrees,
                t: time.toFixed(2),
                layer: spriteName
            });
        }

        // Debounced Persistent Save
        clearSaveTimeout('rotation');
        saveTimeoutRefs.current.rotation = setTimeout(() => {
            startTransition(async () => {
                try {
                    const currentConfig = configRef.current;
                    if (!currentConfig) return;
                    const updatedConfig = JSON.parse(JSON.stringify(currentConfig));
                    const layer = (updatedConfig.layers || []).find(l => l.sprite_name === spriteName);
                    if (!layer) return;

                    if (time > 0.1) {
                        if (!layer.behaviors) layer.behaviors = [];
                        let matchesFound = false;
                        layer.behaviors.forEach((b, idx) => {
                            if (b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.2) {
                                layer.behaviors[idx].rotation = degrees;
                                matchesFound = true;
                            }
                        });

                        if (!matchesFound) {
                            layer.behaviors.push({
                                type: 'location',
                                rotation: degrees,
                                time_offset: parseFloat(time.toFixed(2)),
                                interpolate: true,
                                enabled: true
                            });
                            layer.behaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                        }
                    } else {
                        const loc = (layer.behaviors || []).find(b => b.type === 'location' && b.time_offset === undefined);
                        if (loc) {
                            loc.rotation = degrees;
                        } else {
                            layer.rotation = degrees;
                        }
                    }

                    if (executeCommand) {
                        const command = new UpdateConfigCommand(
                            'scene',
                            asset.name,
                            currentConfig,
                            updatedConfig,
                            null, // Don't refresh
                            `Updated rotation for ${spriteName}`
                        );
                        await executeCommand(command);
                        console.log(`[Transform] ${spriteName} -> rotation:${degrees}, t:${time.toFixed(2)}s`);
                    } else {
                        const res = await fetch(`${API_BASE}/scenes/${encodeURIComponent(asset.name)}/config`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updatedConfig)
                        });
                        if (!res.ok) throw new Error(await res.text());
                        await refresh();
                    }
                } catch (e) {
                    console.error("Failed to update rotation (debounced):", e);
                    if (refresh) await refresh();
                    toast.error(e.message);
                }
            });
        }, 500);
    }, [asset.config, asset.name, refresh, executeCommand, updateAssetLocal]);

    const handleSpriteScaleChanged = useCallback(async (spriteName, newScale, time = 0) => {
        if (!asset.config) return;

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedLayers = (asset.config?.layers || []).map(l => {
                if (l.sprite_name !== spriteName) return l;

                const behaviors = l.behaviors || [];
                let nextBehaviors = [...behaviors];

                if (time > 0.1) {
                    let matchesFound = false;
                    nextBehaviors = behaviors.map(b => {
                        if (b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.1) {
                            matchesFound = true;
                            return { ...b, scale: newScale };
                        }
                        return b;
                    });

                    if (!matchesFound) {
                        nextBehaviors.push({
                            type: 'location',
                            scale: newScale,
                            time_offset: parseFloat(time.toFixed(2)),
                            interpolate: true,
                            enabled: true
                        });
                        nextBehaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                    }
                    return { ...l, behaviors: nextBehaviors };
                } else {
                    const baseIdx = behaviors.findIndex(b => b.type === 'location' && b.time_offset === undefined);
                    if (baseIdx >= 0) {
                        nextBehaviors[baseIdx] = { ...nextBehaviors[baseIdx], scale: newScale };
                        return { ...l, behaviors: nextBehaviors, scale: newScale };
                    } else {
                        return { ...l, scale: newScale };
                    }
                }
            });
            updateAssetLocal('scene', asset.name, { ...asset.config, layers: updatedLayers }, {
                scale: newScale,
                t: time.toFixed(2),
                layer: spriteName
            });
        }

        // Debounced Persistent Save
        clearSaveTimeout('scale');
        saveTimeoutRefs.current.scale = setTimeout(() => {
            startTransition(async () => {
                try {
                    const currentConfig = configRef.current;
                    if (!currentConfig) return;
                    const updatedConfig = JSON.parse(JSON.stringify(currentConfig));
                    const layer = (updatedConfig.layers || []).find(l => l.sprite_name === spriteName);
                    if (!layer) throw new Error(`Layer ${spriteName} not found`);

                    if (time > 0.1) {
                        if (!layer.behaviors) layer.behaviors = [];
                        let matchesFound = false;
                        layer.behaviors.forEach((b, idx) => {
                            if (b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.1) {
                                layer.behaviors[idx] = { ...b, scale: newScale };
                                matchesFound = true;
                            }
                        });

                        if (!matchesFound) {
                            const kf = {
                                type: 'location',
                                scale: newScale,
                                time_offset: parseFloat(time.toFixed(2)),
                                interpolate: true,
                                enabled: true
                            };
                            layer.behaviors.push(kf);
                            layer.behaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                        }
                    } else {
                        layer.scale = newScale;
                        if (layer.behaviors) {
                            const baseLoc = layer.behaviors.find(b => b.type === 'location' && b.time_offset === undefined);
                            if (baseLoc) baseLoc.scale = newScale;
                        }
                    }

                    if (executeCommand) {
                        const command = new UpdateConfigCommand(
                            'scene',
                            asset.name,
                            currentConfig,
                            updatedConfig,
                            null, // Don't refresh
                            time > 0.1 ? `Keyframed scale for ${spriteName} at ${time.toFixed(1)}s` : `Updated base scale for ${spriteName}`
                        );
                        await executeCommand(command);
                        console.log(`[Transform] ${spriteName} -> scale:${newScale.toFixed(2)}, t:${time.toFixed(2)}s`);
                    } else {
                        const res = await fetch(`${API_BASE}/scenes/${encodeURIComponent(asset.name)}/config`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updatedConfig)
                        });
                        if (!res.ok) throw new Error(await res.text());
                        toast.success(time > 0.1 ? `Keyframed scale for ${spriteName} at ${time.toFixed(1)}s` : `Updated base scale for ${spriteName}`);
                        await refresh();
                    }
                } catch (e) {
                    console.error("Failed to update scale (debounced):", e);
                    toast.error(e.message);
                    if (refresh) await refresh();
                }
            });
        }, 500);
    }, [asset.config, asset.name, refresh, executeCommand, updateAssetLocal]);

    const handleKeyframeMove = useCallback((layerName, behaviorIndex, newTime, commit) => {
        if (!asset.config) return;

        console.log(`[useTransformEditor] handleKeyframeMove: ${layerName}, index: ${behaviorIndex}, time: ${newTime.toFixed(2)}, commit: ${commit}`);

        let newIndex = behaviorIndex;

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedLayers = (asset.config?.layers || []).map(l => {
                if (l.sprite_name !== layerName) return l;

                const behaviors = l.behaviors || [];
                if (!behaviors[behaviorIndex]) return l;

                const nextBehaviors = [...behaviors];
                const behaviorBeforeSort = { ...nextBehaviors[behaviorIndex], time_offset: parseFloat(newTime.toFixed(2)) };
                nextBehaviors[behaviorIndex] = behaviorBeforeSort;

                if (commit) {
                    nextBehaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                    // Find the new index of our moved behavior
                    newIndex = nextBehaviors.findIndex(b => b === behaviorBeforeSort);
                    console.log(`[useTransformEditor] Sort complete. New index: ${newIndex}`);
                }

                return { ...l, behaviors: nextBehaviors };
            });

            updateAssetLocal('scene', asset.name, { ...asset.config, layers: updatedLayers }, {
                t: newTime.toFixed(2),
                layer: layerName,
                action: commit ? 'move-commit' : 'move-drag'
            });
        }

        if (!commit) return newIndex; // Return current or new index even if not committing to DB yet

        startTransition(async () => {
            try {
                if (!asset.config) return;
                const updatedConfig = JSON.parse(JSON.stringify(asset.config));
                const layer = (updatedConfig.layers || []).find(l => l.sprite_name === layerName);

                if (!layer || !layer.behaviors || !layer.behaviors[behaviorIndex]) return;

                const b = layer.behaviors[behaviorIndex];
                // Use a smaller threshold or just rely on the time_offset check
                if (Math.abs(b.time_offset - newTime) < 0.001) return;

                b.time_offset = parseFloat(newTime.toFixed(2));
                layer.behaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));

                const res = await fetch(`${API_BASE}/scenes/${encodeURIComponent(asset.name)}/config`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedConfig)
                });

                if (!res.ok) throw new Error(await res.text());

                toast.success(`Moved keyframe to ${newTime.toFixed(2)}s`);
                await refresh();
            } catch (e) {
                console.error('Failed to move keyframe:', e);
                toast.error(`Failed to move keyframe: ${e.message}`);
                if (refresh) await refresh();
            }
        });

        return newIndex;
    }, [asset.config, asset.name, refresh, updateAssetLocal]);

    const handleKeyframeDelete = useCallback(async (layerName, behaviorIndex) => {
        if (!confirm(`Are you sure you want to delete this keyframe?`)) return;
        if (!asset.config) return;

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedLayers = (asset.config?.layers || []).map(l => {
                if (l.sprite_name !== layerName) return l;

                const behaviors = (l.behaviors || []).filter((_, idx) => idx !== behaviorIndex);
                return { ...l, behaviors };
            });

            updateAssetLocal('scene', asset.name, { ...asset.config, layers: updatedLayers }, {
                action: 'delete-keyframe',
                layer: layerName
            });
        }

        startTransition(async () => {
            try {
                if (!asset.config) return;
                const updatedConfig = JSON.parse(JSON.stringify(asset.config));
                const layer = (updatedConfig.layers || []).find(l => l.sprite_name === layerName);

                if (!layer || !layer.behaviors || !layer.behaviors[behaviorIndex]) {
                    toast.error(`Keyframe not found`);
                    return;
                }

                // Remove behavior
                layer.behaviors.splice(behaviorIndex, 1);

                const res = await fetch(`${API_BASE}/scenes/${encodeURIComponent(asset.name)}/config`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedConfig)
                });

                if (!res.ok) throw new Error(await res.text());

                toast.success(`Deleted keyframe for ${layerName}`);
                await refresh();
            } catch (e) {
                console.error('Failed to delete keyframe:', e);
                toast.error(`Failed to delete keyframe: ${e.message}`);
                if (refresh) await refresh();
            }
        });
    }, [asset.config, asset.name, refresh, updateAssetLocal]);

    return {
        handleSpritePositionChanged,
        handleSpriteRotationChanged,
        handleSpriteScaleChanged,
        handleKeyframeMove,
        handleKeyframeDelete,
        isUpdating: isPending
    };
}
