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
        setSelectedKeyframe({ spriteName, behaviorIndex, time });
    }, []);

    const handleBehaviorSelect = useCallback((spriteName, behaviorIndex) => {
        setSelectedKeyframe({ spriteName, behaviorIndex, time: currentTime });
    }, [currentTime]);

    const handleLayerUpdate = useCallback((spriteName, updates) => {
        if (!asset.config) return;
        let updatedConfig = JSON.parse(JSON.stringify(asset.config));
        const layer = (updatedConfig.layers || []).find(l => l.sprite_name === spriteName);
        if (layer) {
            Object.assign(layer, updates);
            saveConfig(updatedConfig, `Updated ${spriteName}`);
        }
    }, [asset.config, saveConfig]);

    const handleSpriteSelectedWithTimelineSync = useCallback((spriteName, allSelected) => {
        handleSpriteSelected(spriteName, allSelected);
        if (spriteName) {
            setSelectedKeyframe({ spriteName, behaviorIndex: null, time: 0 });
        }
    }, [handleSpriteSelected]);

    const keyboardShortcuts = useSceneKeyboardShortcuts({
        selectedImage,
        currentTime,
        setCurrentTime,
        sceneDuration: 30,
        layers: asset.config?.layers || [],
        onLayerUpdate: handleLayerUpdate,
        onSpriteSelected: handleSpriteSelectedWithTimelineSync,
        onKeyframeDelete: handleKeyframeDelete,
        undo,
        redo,
        selectedKeyframe,
        inputContext,
        isPlaying,
        onPlayPause: setIsPlaying
    });

    const theatreResizable = useResizableRatio(
        asset?.name ? `papeterie-theatre-timeline-split-${asset.name}` : 'papeterie-theatre-timeline-split-default',
        0.65,
        { minRatio: 0.3, maxRatio: 0.85, direction: 'vertical' }
    );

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
        if (theatreResizable.ratio >= 0.95) {
            theatreResizable.setRatio(0.65);
        } else {
            const laneCount = asset.config?.layers?.length || 0;
            const minLanes = Math.min(laneCount, 2);
            const neededHeight = 28 + 40 + (minLanes * 34); // Ruler + Controls + Lanes
            const containerHeight = theatreTimelineContainerRef.current?.offsetHeight || 800;
            const targetRatio = Math.min(0.98, 1 - (neededHeight / containerHeight));
            theatreResizable.setRatio(targetRatio);
        }
    }, [theatreResizable, asset.config?.layers?.length]);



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
            const spriteCount = asset.config?.layers?.length || 0;
            const timelineHeight = 66 + (spriteCount * 34);
            const containerHeight = theatreTimelineContainerRef.current?.offsetHeight || 1000;
            theatreResizable.setRatio(Math.max(0.65, 1 - (timelineHeight / containerHeight)));
        } else {
            mainLayoutResizable.setRatio(0.67);
            theatreResizable.setRatio(0.65);
        }
    }, [isExpanded, asset.config?.layers?.length, mainLayoutResizable.setRatio, theatreResizable.setRatio]);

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
