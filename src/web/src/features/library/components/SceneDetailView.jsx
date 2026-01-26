import React, { useRef } from 'react';

import { AssetDetailLayout } from './AssetDetailLayout';
import { DeleteConfirmationDialog } from './DeleteConfirmationDialog';
import { SpriteSelectionDialog } from '../../editor/components/SpriteSelectionDialog';
import { SceneConfigPanel } from './SceneConfigPanel';
import { SceneMainContent } from './SceneMainContent';

import { useSceneDetail } from '../hooks/useSceneDetail';
import './SceneDetailView.css';

export function SceneDetailView({
    asset,
    user,
    refresh,
    onDelete,
    isExpanded,
    toggleExpand,
    sprites,
    onOpenSprite,
    updateAssetLocal,
    setContextualActions,
    initialState,
    saveSceneState
}) {
    const detail = useSceneDetail({
        asset,
        user,
        refresh,
        onDelete,
        isExpanded,
        updateAssetLocal,
        setContextualActions,
        initialState,
        saveSceneState
    });

    const configScrollRef = useRef(null);

    // Assembly of Config Content
    const renderConfigContent = () => (
        <SceneConfigPanel
            {...detail}
            onOpenSprite={onOpenSprite}
            configScrollRef={configScrollRef}
            handleLayerUpdateFromInspector={detail.handleLayerUpdate} // Assuming direct pass for now
        />
    );

    // Assembly of Visual Content
    const renderVisualContent = () => (
        <SceneMainContent
            {...detail}
            toggleExpand={toggleExpand}
            isExpanded={isExpanded}
            startTheatreResize={(e, container) => detail.theatreResizable.startResize(e, container)}
            handleTheatreResizeDoubleClick={detail.handleTheatreResizeDoubleClick}
            handleTimelineArrow={detail.keyboardShortcuts.handleTimelineArrow}
            handleListArrow={detail.keyboardShortcuts.handleListArrow}
            userId={detail.userId}
        />
    );

    if (detail.showSpriteLibrary) {
        return (
            <SpriteSelectionDialog
                sprites={sprites || []}
                sceneSprites={(asset.config?.layers || []).map(l => l.sprite_name).filter(Boolean)}
                sceneName={asset.name}
                onAdd={detail.handleAddSprite}
                onRemoveFromScene={detail.handleRemoveLayer}
                onClose={() => detail.setShowSpriteLibrary(false)}
            />
        );
    }

    return (
        <>
            <DeleteConfirmationDialog
                isOpen={detail.showDeleteDialog}
                onClose={() => detail.setShowDeleteDialog(false)}
                onConfirm={detail.handleConfirmDelete}
                type="scene"
                assetName={asset.name}
            />

            <AssetDetailLayout
                resizableState={detail.mainLayoutResizable}
                onResizeHandleDoubleClick={detail.handleResizeHandleDoubleClick}
                isExpanded={false}
                visualContent={renderVisualContent()}
                configContent={renderConfigContent()}
            />
        </>
    );
}
