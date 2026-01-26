import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { AssetSelectionGrid } from '../../library/components/AssetSelectionGrid';
import { NewSpriteForm } from '../../library/components/NewSpriteForm';
import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';
import { DeleteConfirmationDialog } from '../../library/components/DeleteConfirmationDialog';
import { API_BASE, ASSET_BASE } from '../../../config';

/**
 * SpriteSelectionDialog - NOT a fixed dialog, renders inline like SceneSelectionDialog
 * 
 * @param {Array} sprites - All available sprites (from /sprites endpoint)
 * @param {Array} sceneSprites - Names of sprites already in the current scene
 * @param {string} sceneName - Name of the current scene (for persisting filter preference)
 * @param {string} sceneOriginalUrl - URL to the original scene image (optional)
 * @param {function} onAdd - Callback when sprite is selected
 * @param {function} onRemoveFromScene - Callback to remove sprite from scene: (spriteName) => void
 * @param {function} onClose - Callback to close dialog
 * @param {function} onRefresh - Callback to refresh sprite list after delete
 * @param {function} onOpenWorkshop - Callback to open workshop for a scene: (sceneName) => void
 */
export const SpriteSelectionDialog = ({
    sprites,
    sceneSprites = [],
    sceneName,
    sceneOriginalUrl,
    onAdd,
    onRemoveFromScene,
    onClose,
    onRefresh,
    onOpenWorkshop
}) => {
    const [showUpload, setShowUpload] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);

    // Get persisted filter preference for this scene, default to 'global'
    const getInitialFilter = () => {
        if (!sceneName) return 'global';
        const stored = localStorage.getItem(`papeterie-sprite-filter-${sceneName}`);
        return stored || 'global';
    };

    const [filter, setFilter] = useState(getInitialFilter);
    const [globalSprites, setGlobalSprites] = useState([]);
    const [loadingGlobal, setLoadingGlobal] = useState(false);

    // Persist filter choice when it changes
    const handleFilterChange = (newFilter) => {
        console.log(`[SpriteSelectionDialog] Filter changed from ${filter} to ${newFilter}`);
        setFilter(newFilter);
        if (sceneName) {
            localStorage.setItem(`papeterie-sprite-filter-${sceneName}`, newFilter);
        }
    };

    // Fetch global sprites when filter changes to 'global' or on mount if default is global
    useEffect(() => {
        if (filter === 'global' && globalSprites.length === 0) {
            setLoadingGlobal(true);
            fetch(`${API_BASE}/sprites/global`, { credentials: 'include' })
                .then(res => res.json())
                .then(data => {
                    setGlobalSprites(data || []);
                })
                .catch(err => {
                    console.error('Failed to fetch global sprites:', err);
                })
                .finally(() => setLoadingGlobal(false));
        }
    }, [filter, globalSprites.length]);

    // Check if an item is a scene original (has .original in name or path contains scenes/)
    const isSceneOriginal = (item) => {
        if (item.isOriginal) return true;
        const name = item.name || '';
        return name.includes('.original') || (item.image_url && item.image_url.includes('/scenes/'));
    };

    // Build items list based on filter
    const getFilteredItems = () => {
        const sceneSpriteItems = sprites.filter(s => sceneSprites.includes(s.name));
        console.log(`[SpriteSelectionDialog] Current filter: ${filter}`);
        console.log(`[SpriteSelectionDialog] Props: sprites=${sprites.length}, sceneSprites=${sceneSprites.length}`);
        console.log(`[SpriteSelectionDialog] sceneSprites list:`, sceneSprites);

        if (filter === 'scene') {
            console.log(`[SpriteSelectionDialog] Returning ${sceneSpriteItems.length} items for 'scene' filter`);
            // Show sprites in scene + original image if available
            // Add original image as first item if available
            if (sceneOriginalUrl) {
                return [{ name: 'Original', isOriginal: true, image_url: sceneOriginalUrl }, ...sceneSpriteItems];
            }
            return sceneSpriteItems;
        }
        // Global: show all sprites from global endpoint
        console.log(`[SpriteSelectionDialog] Returning ${globalSprites.length} items for 'global' filter`);
        return globalSprites;
    };

    const filteredItems = getFilteredItems();

    // Delete handler - only for sprites in /sprites folder (not scene-based)
    const handleDelete = (item) => {
        // Don't allow deleting scene-based images or originals
        if (isSceneOriginal(item)) {
            toast.error('Cannot delete scene-based images from here');
            return;
        }
        setItemToDelete(item);
    };

    const handleConfirmDelete = async (mode) => {
        if (!itemToDelete) return;

        try {
            const res = await fetch(`${API_BASE}/sprites/${encodeURIComponent(itemToDelete.name)}?mode=${mode}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.detail || 'Delete failed');
            }
            toast.success(`Deleted "${itemToDelete.name}" permanently`);
            // Refresh global list
            setGlobalSprites(prev => prev.filter(s => s.name !== itemToDelete.name));
            if (onRefresh) onRefresh();
        } catch (e) {
            toast.error(`Failed to delete: ${e.message}`);
        } finally {
            setItemToDelete(null);
        }
    };

    // Remove from scene handler
    const handleRemove = (item) => {
        console.log(`[SpriteSelectionDialog] Removing sprite '${item.name}' from current scene (NOT deleting asset)`);
        if (onRemoveFromScene && !item.isOriginal) {
            onRemoveFromScene(item.name);
        }
    };

    // Workshop handler - opens workshop for the scene
    const handleWorkshop = (item) => {
        if (onOpenWorkshop && item.image_url) {
            // Extract scene name from image_url (e.g., /users/default/scenes/TestScene/...)
            const match = item.image_url.match(/\/scenes\/([^/]+)\//);
            if (match) {
                onOpenWorkshop(match[1]);
            }
        }
    };

    // Check if item can be deleted (only sprites folder items, not scene-based)
    const canDelete = (item) => {
        if (isSceneOriginal(item)) return false;
        return true;
    };

    // Check if item can be removed from scene (allowed if in scene, even in global view)
    const canRemove = (item) => {
        if (item.isOriginal) return false;
        if (onRemoveFromScene == null) return false;

        // In scene filter: everything can be removed (unless original)
        if (filter === 'scene') return true;

        // Global/Library filter: only allow removal if it's already in the scene
        return sceneSprites.includes(item.name);
    };

    // Get tooltip for removal button
    const getRemoveTooltip = (item) => {
        return `Remove "${item.name}" from ${sceneName || 'current scene'}`;
    };

    // Check if item is disabled (cannot be added to scene)
    const isItemDisabled = (item) => {
        return isSceneOriginal(item);
    };

    // Get tooltip for disabled items
    const getDisabledTooltip = (item) => {
        if (isSceneOriginal(item)) {
            return 'Unable to add originals, use the workshop';
        }
        return 'This item cannot be selected';
    };

    // Show workshop icon for scene originals
    const showWorkshopIcon = (item) => {
        return isSceneOriginal(item) && onOpenWorkshop != null;
    };

    // Upload form view
    if (showUpload) {
        return (
            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h2>Upload New Sprite</h2>
                    <Button
                        variant="secondary"
                        onClick={() => setShowUpload(false)}
                        icon="back"
                    >
                        Back
                    </Button>
                </div>
                <div className="card glass" style={{ padding: '24px', maxWidth: '600px' }}>
                    <NewSpriteForm
                        onSuccess={(name) => {
                            setShowUpload(false);
                            onAdd({ name });
                        }}
                        onCancel={() => setShowUpload(false)}
                    />
                </div>
            </div>
        );
    }

    // Filter toggle component
    const filterToggle = (
        <div className="flex items-center gap-1">
            <Button
                variant={filter === 'scene' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => handleFilterChange('scene')}
            >
                In Scene
            </Button>
            <Button
                variant={filter === 'global' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => handleFilterChange('global')}
                loading={loadingGlobal && filter === 'global'}
            >
                Global
            </Button>
        </div>
    );

    // Main grid view - with filter in header
    return (
        <>
            <DeleteConfirmationDialog
                isOpen={!!itemToDelete}
                onClose={() => setItemToDelete(null)}
                onConfirm={handleConfirmDelete}
                type="sprite"
                assetName={itemToDelete?.name}
            />
            <AssetSelectionGrid
                title="Add Sprite to Scene"
                headerMiddle={filterToggle}
                items={filteredItems}
                onSelect={onAdd}
                onCreate={() => setShowUpload(true)}
                onCancel={onClose}
                cancelLabel="Close"
                onRemove={handleRemove}
                canRemove={canRemove}
                onDelete={handleDelete}
                canDelete={canDelete}
                isItemDisabled={isItemDisabled}
                getDisabledTooltip={getDisabledTooltip}
                getRemoveTooltip={getRemoveTooltip}
                onWorkshop={handleWorkshop}
                showWorkshopIcon={showWorkshopIcon}
                searchPlaceholder="Search sprites..."
                createLabel="Upload New"
                itemIcon="sprites"
                getItemName={(item) => item.name}
                getItemSubtitle={(item) => {
                    if (item.isOriginal) return 'Original Image';
                    if (isSceneOriginal(item)) return '🔧 Use workshop';
                    if (sceneSprites.includes(item.name)) return '✓ In scene';
                    return null;
                }}
                renderThumbnail={(item) => (
                    <img
                        src={`${ASSET_BASE}${item.image_url}`}
                        alt=""
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                    />
                )}
            />
        </>
    );
};
