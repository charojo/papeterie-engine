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
        inputContext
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
        const spriteCount = asset.config?.layers?.length || 0;
        const timelineHeight = 66 + (spriteCount * 34);
        const containerHeight = theatreTimelineContainerRef.current?.offsetHeight || 1000;
        const targetTheatreRatio = 1 - (timelineHeight / containerHeight);

        if (theatreResizable.ratio >= targetTheatreRatio - 0.02) {
            theatreResizable.setRatio(0.65);
        } else {
            theatreResizable.setRatio(targetTheatreRatio);
        }
    }, [asset.config?.layers?.length, theatreResizable]);

    // Global Hotkeys: Undo/Redo and Deletion
    useEffect(() => {
        const handleKeyDown = (e) => {
            const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') {
                e.preventDefault();
                undo();
            } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
                e.preventDefault();
                redo();
            } else if (!isInput && ['Delete', 'Backspace'].includes(e.key)) {
                if (selectedKeyframe) {
                    e.preventDefault();
                    handleKeyframeDelete(selectedKeyframe.spriteName, selectedKeyframe.behaviorIndex);
                    setSelectedKeyframe(null);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo, selectedKeyframe, handleKeyframeDelete]);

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
            play: (
                <div className="flex items-center gap-1">
                    <button
                        className="p-1 px-2 rounded hover:bg-bg-elevated transition-colors text-text-muted hover:text-primary flex items-center gap-1.5"
                        onClick={() => setIsPlaying(!isPlaying)}
                        title={isPlaying ? "Pause Scene" : "Play Scene"}
                    >
                        <Icon name={isPlaying ? "pause" : "play"} size={16} />
                        <span className="text-xxs font-semibold uppercase tracking-wider">{isPlaying ? "Pause" : "Play"}</span>
                    </button>
                    <div className="text-xxs font-mono text-text-muted/60 min-w-[50px]">
                        {currentTime.toFixed(2)}s
                    </div>
                </div>
            ),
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
    }, [setContextualActions, asset, isPlaying, currentTime, setIsPlaying, assetController.handleDeleteClick]);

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
