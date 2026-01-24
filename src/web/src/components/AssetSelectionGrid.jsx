import React, { useState, useEffect } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';
import './AssetSelectionGrid.css';

/**
 * AssetSelectionGrid - Unified grid for selecting scenes or sprites
 * 
 * @param {string} title - Header title
 * @param {React.Node} headerMiddle - Optional content between title and search (e.g., filters)
 * @param {Array} items - Array of items to display
 * @param {function} onSelect - Callback when item is selected
 * @param {function} onCreate - Callback for "Create New" action
 * @param {function} onCancel - Optional callback for Cancel (also binds Escape key)
 * @param {function} onRemove - Optional callback to remove from scene: (item) => void
 * @param {function} canRemove - Optional function to check if item can be removed: (item) => boolean
 * @param {function} onDelete - Optional callback for permanent delete: (item) => void
 * @param {function} canDelete - Optional function to check if item can be deleted: (item) => boolean
 * @param {function} isItemDisabled - Optional function to check if item is disabled: (item) => boolean
 * @param {function} getDisabledTooltip - Optional function to get tooltip for disabled items: (item) => string
 * @param {function} onWorkshop - Optional callback when workshop icon is clicked: (item) => void
 * @param {function} showWorkshopIcon - Optional function to check if workshop icon should show: (item) => boolean
 * @param {string} searchPlaceholder - Placeholder for search input
 * @param {string} createLabel - Label for create button (e.g., "Create", "Upload New")
 * @param {string} itemIcon - Icon name for items
 * @param {function} renderThumbnail - Function to render thumbnail: (item) => React.Node
 * @param {function} getItemName - Function to get item name: (item) => string
 * @param {function} getItemSubtitle - Function to get subtitle: (item) => string
 */
export const AssetSelectionGrid = ({
    title,
    headerMiddle,
    items = [],
    onSelect,
    onCreate,
    onCancel,
    onRemove,
    canRemove = () => false,
    onDelete,
    canDelete = () => false,
    isItemDisabled = () => false,
    getDisabledTooltip = () => 'This item cannot be selected',
    onWorkshop,
    showWorkshopIcon = () => false,
    searchPlaceholder = 'Search...',
    createLabel = 'Create',
    cancelLabel = 'Cancel',
    itemIcon = 'scene',
    renderThumbnail,
    getItemName = (item) => item?.name || 'Unnamed',
    getItemSubtitle = () => null,
    getRemoveTooltip = (item) => `Remove "${item?.name || 'item'}"`
}) => {
    const [search, setSearch] = useState('');

    // Escape key handler
    useEffect(() => {
        if (!onCancel) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onCancel();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onCancel]);

    const filteredItems = (items || []).filter(item => {
        if (!item) return false;
        const name = getItemName(item) || '';
        return name.toLowerCase().includes((search || '').toLowerCase());
    });

    const handleRemoveClick = (e, item) => {
        e.stopPropagation();
        if (onRemove && canRemove(item)) {
            onRemove(item);
        }
    };

    const handleDeleteClick = (e, item) => {
        e.stopPropagation();
        if (onDelete && canDelete(item)) {
            onDelete(item);
        }
    };

    const handleWorkshopClick = (e, item) => {
        e.stopPropagation();
        if (onWorkshop) {
            onWorkshop(item);
        }
    };

    const handleItemClick = (item) => {
        if (isItemDisabled(item)) return;
        onSelect(item);
    };

    return (
        <div className="asset-selection-grid-container bg-base">
            <div className="asset-selection-grid-header">
                <h2>{title}</h2>
                {headerMiddle && <div className="asset-selection-grid-header-middle">{headerMiddle}</div>}
                <div className="asset-selection-grid-controls">
                    <input
                        className="input asset-selection-grid-search"
                        placeholder={searchPlaceholder}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    {onCancel && (
                        <Button
                            variant="secondary"
                            onClick={onCancel}
                        >
                            {cancelLabel}
                        </Button>
                    )}
                </div>
            </div>

            <div className="asset-selection-grid">
                {/* Always show Create as the first item */}
                <div
                    className="card glass btn create-item-card"
                    data-testid="create-item-button"
                    onClick={onCreate}
                >
                    <Icon name="add" variant="roomy" color="var(--color-primary)" />
                    <span className="create-item-label">{createLabel}</span>
                </div>

                {filteredItems.map(item => {
                    const showRemove = onRemove && canRemove(item);
                    const showDelete = onDelete && canDelete(item);
                    const showWorkshop = onWorkshop && showWorkshopIcon(item);
                    const disabled = isItemDisabled(item);
                    const hasActions = showRemove || showDelete || showWorkshop;

                    return (
                        <div
                            key={getItemName(item)}
                            data-testid={`item-${getItemName(item)}`}
                            className={`card glass btn asset-item-card ${disabled ? 'disabled' : ''}`}
                            onClick={() => handleItemClick(item)}
                            title={disabled ? getDisabledTooltip(item) : getItemName(item)}
                        >
                            {/* Thumbnail area */}
                            {renderThumbnail && (
                                <div className={`asset-item-thumbnail-wrapper ${disabled ? 'grayscale' : ''}`}>
                                    {renderThumbnail(item)}
                                </div>
                            )}

                            {/* Name row */}
                            <div className="asset-item-name-row">
                                <Icon name={itemIcon} />
                                <span className="asset-item-name-text" title={getItemName(item)}>
                                    {getItemName(item)}
                                </span>
                            </div>

                            {/* Subtitle */}
                            {getItemSubtitle(item) && (
                                <div className="asset-item-subtitle">
                                    {getItemSubtitle(item)}
                                </div>
                            )}

                            {/* Action buttons */}
                            {hasActions && (
                                <div className="asset-item-actions">
                                    {showWorkshop && (
                                        <button
                                            className="asset-item-action-btn workshop"
                                            onClick={(e) => handleWorkshopClick(e, item)}
                                            title="Open in Workshop"
                                            aria-label="Open in Workshop"
                                            data-testid="action-workshop"
                                        >
                                            <Icon name="optimize" size={14} />
                                        </button>
                                    )}
                                    {showRemove && (
                                        <button
                                            className="asset-item-action-btn remove"
                                            onClick={(e) => handleRemoveClick(e, item)}
                                            title={getRemoveTooltip(item)}
                                            aria-label={getRemoveTooltip(item)}
                                            data-testid="action-remove"
                                        >
                                            <Icon name="close" size={14} />
                                        </button>
                                    )}
                                    {showDelete && (
                                        <button
                                            className="asset-item-action-btn delete"
                                            onClick={(e) => handleDeleteClick(e, item)}
                                            title={`Delete "${getItemName(item)}" permanently`}
                                            aria-label={`Delete "${getItemName(item)}" permanently`}
                                            data-testid="action-delete"
                                        >
                                            <Icon name="delete" size={14} />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}

                {filteredItems.length === 0 && (
                    <div className="asset-selection-grid-empty">No items found.</div>
                )}
            </div>
        </div>
    );
};
