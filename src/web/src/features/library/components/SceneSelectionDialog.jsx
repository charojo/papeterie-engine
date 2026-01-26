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
            cancelLabel="Close"
            searchPlaceholder="Search scenes..."
            createLabel="Create Scene"
            itemIcon="scene"
            enableZoom={true}
            getItemName={(scene) => scene.name}
            renderThumbnail={(scene) => {
                const layerCount = scene.config?.layers?.length || 0;

                let content = null;
                const backgroundUrl = scene.config?.background_image;
                const firstSprite = scene.used_sprites?.[0];

                if (backgroundUrl) {
                    content = (
                        <img
                            src={`${ASSET_BASE}${backgroundUrl}`}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                    );
                } else if (firstSprite) {
                    content = (
                        <div className="relative w-full h-full flex items-center justify-center bg-bg-surface-glass">
                            <img
                                src={`${ASSET_BASE}/assets/users/${scene.creator || 'default'}/sprites/${firstSprite}/${firstSprite}.png`}
                                alt=""
                                className="w-full h-full object-contain"
                                onError={(e) => { e.target.style.display = 'none'; }}
                            />
                        </div>
                    );
                } else {
                    content = (
                        <div className="flex items-center justify-center w-full h-full text-subtle/20 bg-bg-surface-glass">
                            <Icon name="scene" size={48} />
                        </div>
                    );
                }

                return (
                    <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
                        {content}
                        <div className="absolute top-1 left-1 px-1 py-0.5 rounded bg-bg-surface-glass backdrop-blur-sm text-text-main text-[10px] font-medium flex items-center gap-1 shadow-sm z-10">
                            <Icon name="layers" size={8} className="text-text-muted" />
                            {layerCount}
                        </div>
                    </div>
                );
            }}
        />
    );
};
