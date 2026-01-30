import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAssetController } from '../../../hooks/useAssetController';
import { useResizableRatio } from '../../../hooks/useResizable';
import { useAnimationState } from '../../../hooks/useAnimationState';
import { useSceneKeyboardShortcuts } from '../../editor/hooks/useSceneKeyboardShortcuts';
import { Icon } from '../../../ui/typography/Icon';
import { API_BASE } from '../../../config';

export function useSceneDetail({ asset, user, refresh, onDelete, isExpanded, updateAssetLocal, setContextualActions, initialState, saveSceneState }) {
    const userId = user?.id || user?.user_id || 'guest';
    const { currentTime, setCurrentTime, isPlaying, setIsPlaying } = useAnimationState(initialState?.currentTime || 0, initialState?.isPlaying || false);

    // Save state on unmount or asset change
    const stateRef = useRef({ currentTime, isPlaying });
    useEffect(() => {
        stateRef.current = { currentTime, isPlaying };
    }, [currentTime, isPlaying]);

    useEffect(() => {
        return () => {
            if (saveSceneState && asset?.name) {
                saveSceneState(asset.name, stateRef.current);
            }
        };
    }, [asset?.name, saveSceneState]);

    const assetController = useAssetController('scene', asset, refresh, onDelete, updateAssetLocal);

    const {
        selectedImage,
        handleSpriteSelected,
        handleKeyframeDelete,
        saveConfig,
        undo,
        redo
    } = assetController;

    const activeLayer = useMemo(() => {
        if (!asset.config?.layers || !selectedImage || selectedImage === 'original') return null;
        return asset.config.layers.find(l => l.sprite_name === selectedImage);
    }, [asset.config, selectedImage]);

    const [selectedKeyframe, setSelectedKeyframe] = useState(null);
    const [detailsMode, setDetailsMode] = useState('off');
    const [inputContext, setInputContext] = useState('vis');
    const theatreTimelineContainerRef = useRef(null);

    const handleKeyframeSelect = useCallback((spriteName, behaviorIndex, time) => {
        handleSpriteSelected(spriteName, null, true);
        setSelectedKeyframe({ spriteName, behaviorIndex, time });
    }, [handleSpriteSelected]);

    const handleBehaviorSelect = useCallback((spriteName, behaviorIndex) => {
        setSelectedKeyframe({ spriteName, behaviorIndex, time: currentTime });
    }, [currentTime]);

    const handleLayerUpdate = useCallback((spriteName, updates, behaviorIndex = null) => {
        if (!asset.config) return;

        // Clone current config for update
        const currentConfig = asset.config;
        const updatedLayers = (currentConfig.layers || []).map(l => {
            if (l.sprite_name !== spriteName) return l;

            if (behaviorIndex !== null && l.behaviors && l.behaviors[behaviorIndex]) {
                const nextBehaviors = [...l.behaviors];
                nextBehaviors[behaviorIndex] = { ...nextBehaviors[behaviorIndex], ...updates };
                return { ...l, behaviors: nextBehaviors };
            } else {
                // Fix for Item 1: Propagation of Z-depth to base behavior
                let nextLayer = { ...l, ...updates };

                if (updates.z_depth !== undefined) {
                    const behaviors = l.behaviors || [];
                    const baseIdx = behaviors.findIndex(b =>
                        b.type === 'location' && (b.time_offset === undefined || b.time_offset === 0)
                    );
                    if (baseIdx >= 0) {
                        const nextBehaviors = [...behaviors];
                        nextBehaviors[baseIdx] = { ...nextBehaviors[baseIdx], z_depth: updates.z_depth };
                        nextLayer.behaviors = nextBehaviors;
                    }
                }

                return nextLayer;
            }
        });

        const newConfig = { ...currentConfig, layers: updatedLayers };

        // Optimistic Update
        if (updateAssetLocal) {
            updateAssetLocal('scene', asset.name, newConfig, {
                layer: spriteName,
                action: 'layer-update',
                ...(updates.z_depth !== undefined && { z: updates.z_depth })
            });
        }

        saveConfig(newConfig, `Updated ${spriteName}`);
    }, [asset.config, saveConfig, updateAssetLocal, asset.name]);

    const handleSpriteSelectedWithTimelineSync = useCallback((spriteName, allSelected) => {
        handleSpriteSelected(spriteName, allSelected, true);
        setSelectedKeyframe(null);
    }, [handleSpriteSelected]);

    const handleKeyframeMoveWithSync = useCallback((spriteName, behaviorIndex, newTime, commit, dy) => {
        console.log(`[useSceneDetail] handleKeyframeMoveWithSync: ${spriteName}, index: ${behaviorIndex}, time: ${newTime.toFixed(2)}, commit: ${commit}`);
        let actualIndex = behaviorIndex;
        if (assetController.handleKeyframeMove) {
            const returnedIndex = assetController.handleKeyframeMove(spriteName, behaviorIndex, newTime, commit, dy);
            if (returnedIndex !== undefined) actualIndex = returnedIndex;
        }

        // Always update time for fluid dragging, and update index if it changed (sorting)
        if (selectedKeyframe && selectedKeyframe.spriteName === spriteName && selectedKeyframe.behaviorIndex === behaviorIndex) {
            if (actualIndex !== behaviorIndex) {
                console.log(`[useSceneDetail] Updating selection index: ${behaviorIndex} -> ${actualIndex}`);
            }
            setSelectedKeyframe({
                ...selectedKeyframe,
                time: newTime,
                behaviorIndex: actualIndex
            });
        }
    }, [assetController, selectedKeyframe]);

    const keyboardShortcuts = useSceneKeyboardShortcuts({
        selectedImage,
        currentTime,
        setCurrentTime,
        sceneDuration: 30,
        layers: asset.config?.layers || [],
        onLayerUpdate: handleLayerUpdate,
        onSpriteSelected: handleSpriteSelectedWithTimelineSync,
        onKeyframeDelete: handleKeyframeDelete,
        onKeyframeMove: handleKeyframeMoveWithSync,
        undo,
        redo,
        selectedKeyframe,
        inputContext,
        isPlaying,
        onPlayPause: setIsPlaying
    });

    const [containerHeight, setContainerHeight] = useState(800);
    useEffect(() => {
        if (theatreTimelineContainerRef.current) {
            const updateHeight = () => {
                if (theatreTimelineContainerRef.current?.offsetHeight) {
                    setContainerHeight(theatreTimelineContainerRef.current.offsetHeight);
                }
            };
            updateHeight();
            const observer = new ResizeObserver(updateHeight);
            observer.observe(theatreTimelineContainerRef.current);
            return () => observer.disconnect();
        }
    }, []);

    const CHROMES = 85; // 41 (controls) + 29 (ruler) + 1 (border-t) + 12px (h-scrollbar safety) + 2px buffer
    const LANE_H = 34;
    const layersCount = asset.config?.layers?.length || 0;

    // To prevent dead space, the timeline shouldn't be taller than all layers combined
    const maxContentH = CHROMES + layersCount * LANE_H;
    // For minimized state, we want to show exactly 2 layers (or fewer if fewer exist)
    const minContentH = CHROMES + Math.min(layersCount, 2) * LANE_H;

    // The user wants at least 60% for theatre (ratio >= 0.6), so timeline max is 40%
    const fitRatio = Math.max(0.6, 1 - (maxContentH / containerHeight));
    const dynamicMinRatio = fitRatio;
    const dynamicMaxRatio = Math.min(0.98, 1 - (minContentH / containerHeight));

    const theatreResizable = useResizableRatio(
        asset?.name ? `papeterie-theatre-timeline-split-${asset.name}` : 'papeterie-theatre-timeline-split-default',
        fitRatio,
        { minRatio: dynamicMinRatio, maxRatio: dynamicMaxRatio, direction: 'vertical' }
    );

    // Enforce constraints and perform auto-fit when layers change
    const lastFitRatioRef = useRef(fitRatio);
    useEffect(() => {
        const currentRatio = theatreResizable.ratio;
        // If we were at the "fit" limit (or are now outside the new bounds), snap to the new fitRatio
        if (Math.abs(currentRatio - lastFitRatioRef.current) < 0.01 || currentRatio < dynamicMinRatio || currentRatio > dynamicMaxRatio) {
            theatreResizable.setRatio(dynamicMinRatio);
        }
        lastFitRatioRef.current = dynamicMinRatio;
    }, [dynamicMinRatio, dynamicMaxRatio, theatreResizable.setRatio]); // theatreResizable.ratio omitted to allow manual resize within bounds

    const mainLayoutResizable = useResizableRatio(
        'papeterie-panel-split',
        0.67,
        { minRatio: 0.3, maxRatio: 0.85, direction: 'horizontal' }
    );

    const handleResizeHandleDoubleClick = useCallback(() => {
        const MAX_LEFT_RATIO = 0.85;
        if (mainLayoutResizable.ratio >= MAX_LEFT_RATIO - 0.02) {
            mainLayoutResizable.setRatio(0.67);
        } else {
            mainLayoutResizable.setRatio(0.85);
        }
    }, [mainLayoutResizable]);

    const handleTheatreResizeDoubleClick = useCallback(() => {
        const currentLayers = asset.config?.layers?.length || 0;
        const minimizedH = CHROMES + Math.min(currentLayers, 2) * LANE_H;

        if (theatreResizable.ratio >= 0.95) {
            theatreResizable.setRatio(fitRatio);
        } else {
            const targetRatio = Math.min(0.98, 1 - (minimizedH / containerHeight));
            theatreResizable.setRatio(targetRatio);
        }
    }, [theatreResizable, asset.config?.layers?.length, containerHeight, fitRatio]);

    useEffect(() => {
        if (!theatreResizable.isResizing && theatreResizable.ratio !== undefined) {
            const timelineHeight = containerHeight * (1 - theatreResizable.ratio);
            const layersCount = asset.config?.layers?.length || 0;
            const capacity = (timelineHeight - CHROMES) / LANE_H;
            console.log(`[debug] Resize complete. Ratio: ${theatreResizable.ratio.toFixed(3)}, Timeline Height: ${timelineHeight.toFixed(1)}px, Layers: ${layersCount}, Capacity: ${capacity.toFixed(2)} layers, ContainerHeight: ${containerHeight}px`);
        }
    }, [theatreResizable.isResizing, theatreResizable.ratio, asset.config?.layers?.length, containerHeight]);



    // Auto-scroll to selected sprite in list
    useEffect(() => {
        if (selectedImage && selectedImage !== 'original') {
            const timeoutId = setTimeout(() => {
                const el = document.getElementById(`sprite-list-item-${selectedImage}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }, 100);
            return () => clearTimeout(timeoutId);
        }
    }, [selectedImage]);

    // Zen Mode (Expansion) Sidebar/Theatre Sync
    useEffect(() => {
        if (isExpanded) {
            mainLayoutResizable.setRatio(0.85);
            // We no longer automatically resize timeline to fit all layers here
            // to keep the UI predictable. Users can resize manually or use double-click.
        } else {
            mainLayoutResizable.setRatio(0.67);
            theatreResizable.setRatio(fitRatio);
        }
    }, [isExpanded, mainLayoutResizable.setRatio, theatreResizable.setRatio, fitRatio]);

    // Restore TopBar contextual actions
    useEffect(() => {
        if (!setContextualActions || !asset) return;

        setContextualActions({
            right: (
                <button
                    className="p-1.5 rounded-full hover:bg-danger-muted text-text-muted hover:text-danger transition-colors"
                    onClick={() => assetController.handleDeleteClick()}
                    title="Delete Scene"
                >
                    <Icon name="delete" size={16} />
                </button>
            )
        });

        return () => setContextualActions(null);
    }, [setContextualActions, asset, assetController.handleDeleteClick]);

    return {
        ...assetController,
        asset,
        currentTime,
        setCurrentTime,
        isPlaying,
        setIsPlaying,
        activeLayer,
        selectedKeyframe,
        setSelectedKeyframe,
        detailsMode,
        setDetailsMode,
        inputContext,
        setInputContext,
        theatreTimelineContainerRef,
        handleKeyframeSelect,
        handleBehaviorSelect,
        handleLayerUpdate,
        handleSpriteSelectedWithTimelineSync,
        keyboardShortcuts,
        theatreResizable,
        mainLayoutResizable,
        handleResizeHandleDoubleClick,
        handleTheatreResizeDoubleClick,
        userId
    };
}
