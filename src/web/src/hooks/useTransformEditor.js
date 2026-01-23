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

        // Get current layer state for logging
        const currentLayer = (asset.config.layers || []).find(l => l.sprite_name === spriteName);
        const existingBehaviorIndex = currentLayer?.behaviors?.findIndex(
            b => isBasePosition ? isBaseLocationBehavior(b) : (b.type === 'location' && Math.abs((b.time_offset || 0) - time) < 0.5)
        ) ?? -1;
        const isUpdate = existingBehaviorIndex >= 0;

        console.log(`[POSITION SAVE] Sprite: ${spriteName} | Position: (${x.toFixed(1)}, ${y.toFixed(1)}) | Time: ${time.toFixed(2)}s | Action: ${isUpdate ? 'UPDATE' : 'CREATE'} ${isBasePosition ? 'base' : 'keyframe'} location behavior`);

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedConfigLocal = JSON.parse(JSON.stringify(asset.config));
            const layer = (updatedConfigLocal.layers || []).find(l => l.sprite_name === spriteName);
            if (layer) {
                if (!layer.behaviors) layer.behaviors = [];

                // For base position: update existing base behavior OR create one
                // For keyframes: create/update at specific time
                if (isBasePosition) {
                    // Find and update existing base behavior, or create new one
                    const baseIdx = layer.behaviors.findIndex(isBaseLocationBehavior);
                    const baseBehavior = {
                        type: 'location',
                        x: Math.round(x),
                        y: Math.round(y),
                        interpolate: true,
                        enabled: true
                        // NO time_offset = base position
                    };
                    if (baseIdx >= 0) {
                        // Update existing, explicitly remove time_offset to ensure it's base
                        const existing = layer.behaviors[baseIdx];
                        delete existing.time_offset;
                        layer.behaviors[baseIdx] = { ...existing, ...baseBehavior };
                    } else {
                        layer.behaviors.unshift(baseBehavior); // Base goes first
                    }
                } else {
                    // Keyframe: find by time or create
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
                updateAssetLocal('scene', asset.name, updatedConfigLocal);
            }
        }

        // Debounced Persistent Save
        clearSaveTimeout('position');
        saveTimeoutRefs.current.position = setTimeout(() => {
            startTransition(async () => {
                try {
                    // Always read the LATEST config from the asset when the debounce fires
                    // to ensure we aren't saving stale state captured when the move started
                    if (!asset.config) return;

                    const updatedConfig = JSON.parse(JSON.stringify(asset.config));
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
                            asset.config,
                            updatedConfig,
                            refresh,
                            `Updated position for ${spriteName} at ${time.toFixed(1)}s`
                        );
                        await executeCommand(command);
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
            const updatedConfigLocal = JSON.parse(JSON.stringify(asset.config));
            const layer = (updatedConfigLocal.layers || []).find(l => l.sprite_name === spriteName);
            if (layer) {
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
                    if (loc) loc.rotation = degrees;
                    else layer.rotation = degrees;
                }
                updateAssetLocal('scene', asset.name, updatedConfigLocal);
            }
        }

        // Debounced Persistent Save
        clearSaveTimeout('rotation');
        saveTimeoutRefs.current.rotation = setTimeout(() => {
            startTransition(async () => {
                try {
                    if (!asset.config) return;
                    const updatedConfig = JSON.parse(JSON.stringify(asset.config));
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
                            asset.config,
                            updatedConfig,
                            refresh,
                            `Updated rotation for ${spriteName}`
                        );
                        await executeCommand(command);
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
            const updatedConfigLocal = JSON.parse(JSON.stringify(asset.config));
            const layer = (updatedConfigLocal.layers || []).find(l => l.sprite_name === spriteName);
            if (layer) {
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
                        layer.behaviors.push({
                            type: 'location',
                            scale: newScale,
                            time_offset: parseFloat(time.toFixed(2)),
                            interpolate: true,
                            enabled: true
                        });
                        layer.behaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                    }
                } else {
                    layer.scale = newScale;
                    if (layer.behaviors) {
                        const baseLoc = layer.behaviors.find(b => b.type === 'location' && b.time_offset === undefined);
                        if (baseLoc) baseLoc.scale = newScale;
                    }
                }
                updateAssetLocal('scene', asset.name, updatedConfigLocal);
            }
        }

        // Debounced Persistent Save
        clearSaveTimeout('scale');
        saveTimeoutRefs.current.scale = setTimeout(() => {
            startTransition(async () => {
                try {
                    if (!asset.config) return;
                    const updatedConfig = JSON.parse(JSON.stringify(asset.config));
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
                            asset.config,
                            updatedConfig,
                            refresh,
                            time > 0.1 ? `Keyframed scale for ${spriteName} at ${time.toFixed(1)}s` : `Updated base scale for ${spriteName}`
                        );
                        await executeCommand(command);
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

    const handleKeyframeMove = useCallback(async (layerName, behaviorIndex, newTime, commit) => {
        if (!commit) return; // Only commit=true saves
        if (!asset.config) return;

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedConfigLocal = JSON.parse(JSON.stringify(asset.config));
            const layer = (updatedConfigLocal.layers || []).find(l => l.sprite_name === layerName);
            if (layer && layer.behaviors && layer.behaviors[behaviorIndex]) {
                layer.behaviors[behaviorIndex].time_offset = parseFloat(newTime.toFixed(2));
                layer.behaviors.sort((a, b) => (a.time_offset || 0) - (b.time_offset || 0));
                updateAssetLocal('scene', asset.name, updatedConfigLocal);
            }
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

                layer.behaviors[behaviorIndex].time_offset = parseFloat(newTime.toFixed(2));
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
    }, [asset.config, asset.name, refresh, updateAssetLocal]);

    const handleKeyframeDelete = useCallback(async (layerName, behaviorIndex) => {
        if (!confirm(`Are you sure you want to delete this keyframe?`)) return;
        if (!asset.config) return;

        // Optimistic Update
        if (updateAssetLocal) {
            const updatedConfigLocal = JSON.parse(JSON.stringify(asset.config));
            const layer = (updatedConfigLocal.layers || []).find(l => l.sprite_name === layerName);
            if (layer && layer.behaviors && layer.behaviors[behaviorIndex]) {
                layer.behaviors.splice(behaviorIndex, 1);
                updateAssetLocal('scene', asset.name, updatedConfigLocal);
            }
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
