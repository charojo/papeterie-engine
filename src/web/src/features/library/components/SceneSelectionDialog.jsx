import React from 'react';
import { AssetSelectionGrid } from './AssetSelectionGrid';
import { Icon } from '../../../ui/typography/Icon';
import { ASSET_BASE } from '../../../config';

export const SceneSelectionDialog = ({ scenes, onSelect, onCreate, onCancel }) => {
    return (
        <AssetSelectionGrid
            title="Open a Scene"
            items={scenes}
            onSelect={onSelect}
            onCreate={onCreate}
            onCancel={onCancel}
            cancelLabel="Cancel"
            searchPlaceholder="Search scenes..."
            createLabel="Create Scene"
            itemIcon="scene"
            getItemName={(scene) => scene.name}
            getItemSubtitle={(scene) => `${scene.config?.layers?.length || 0} Layers`}
            renderThumbnail={(scene) => {
                const backgroundUrl = scene.config?.background_image;
                if (backgroundUrl) {
                    return (
                        <img
                            src={`${ASSET_BASE}${backgroundUrl}`}
                            alt=""
                            className="w-full h-full object-cover rounded-md"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                    );
                }
                const firstSprite = scene.used_sprites?.[0];
                if (firstSprite) {
                    return (
                        <div className="relative w-full h-full flex items-center justify-center bg-bg-base rounded-md ring-1 ring-border/20">
                            <img
                                src={`${ASSET_BASE}/assets/users/${scene.creator || 'default'}/sprites/${firstSprite}/${firstSprite}.png`}
                                alt=""
                                className="max-w-[80%] max-h-[80%] object-contain"
                                onError={(e) => { e.target.style.display = 'none'; }}
                            />
                            <div className="absolute bottom-2 right-2 opacity-30">
                                <Icon name="scene" size={14} />
                            </div>
                        </div>
                    );
                }
                return (
                    <div className="flex items-center justify-center w-full h-full text-subtle/20">
                        <Icon name="scene" size={48} />
                    </div>
                );
            }}
        />
    );
};
