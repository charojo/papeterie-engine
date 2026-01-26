import React, { useState, useEffect } from 'react';
import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';
import { Input } from '../../../ui/forms/Input';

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

    const handleItemClick = (item) => {
        if (isItemDisabled(item)) return;
        onSelect(item);
    };

    return (
        <div className="flex flex-col h-full bg-bg-base overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-bg-surface-glass backdrop-blur-md sticky top-0 z-20">
                <h2 className="text-xl font-bold tracking-tight">{title}</h2>
                {headerMiddle && <div className="flex-1 px-8">{headerMiddle}</div>}
                <div className="flex items-center gap-3">
                    <Input
                        className="w-64 h-9 bg-bg-elevated border-border/50 focus:border-primary"
                        placeholder={searchPlaceholder}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    {onCancel && (
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={onCancel}
                        >
                            {cancelLabel}
                        </Button>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                    {/* Create Card */}
                    <button
                        data-testid="create-item-button"
                        className="flex flex-col items-center justify-center gap-4 h-48 rounded-xl border-2 border-dashed border-border/50 hover:border-primary hover:bg-bg-elevated transition-all group"
                        onClick={onCreate}
                    >
                        <div className="p-3 rounded-full bg-primary-subtle group-hover:bg-primary-muted transition-colors">
                            <Icon name="add" className="w-8 h-8 text-primary" />
                        </div>
                        <span className="font-medium text-text-muted group-hover:text-text-main">{createLabel}</span>
                    </button>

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
                                className={`group relative flex flex-col h-48 rounded-xl border border-border bg-bg-surface hover:border-primary hover:shadow-lg hover:shadow-primary transition-all overflow-hidden cursor-pointer ${disabled ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                                onClick={() => handleItemClick(item)}
                                title={disabled ? getDisabledTooltip(item) : getItemName(item)}
                            >
                                {/* Thumbnail */}
                                {renderThumbnail && (
                                    <div className="flex-1 flex items-center justify-center p-4 bg-bg-base">
                                        {renderThumbnail(item)}
                                    </div>
                                )}

                                {/* Info Footer */}
                                <div className="p-3 bg-bg-elevated border-t border-border/50">
                                    <div className="flex items-center gap-2">
                                        <Icon name={itemIcon} size={14} className="text-primary" />
                                        <span className="font-medium text-sm truncate flex-1">
                                            {getItemName(item)}
                                        </span>
                                    </div>
                                    {getItemSubtitle(item) && (
                                        <div className="text-xxs text-text-muted mt-1 ml-5">
                                            {getItemSubtitle(item)}
                                        </div>
                                    )}
                                </div>

                                {/* Actions (Hover only) */}
                                {hasActions && !disabled && (
                                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {showWorkshop && (
                                            <button
                                                className="p-1.5 rounded-full bg-bg-surface border border-border text-text-muted hover:text-primary hover:border-primary transition-all shadow-sm"
                                                onClick={(e) => { e.stopPropagation(); onWorkshop(item); }}
                                                title="Open in Workshop"
                                            >
                                                <Icon name="optimize" size={12} />
                                            </button>
                                        )}
                                        {showRemove && (
                                            <button
                                                className="p-1.5 rounded-full bg-bg-surface border border-border text-text-muted hover:text-danger hover:border-danger transition-all shadow-sm"
                                                onClick={(e) => { e.stopPropagation(); onRemove(item); }}
                                                title={getRemoveTooltip(item)}
                                            >
                                                <Icon name="close" size={12} />
                                            </button>
                                        )}
                                        {showDelete && (
                                            <button
                                                className="p-1.5 rounded-full bg-bg-surface border border-border text-text-muted hover:text-danger hover:border-danger transition-all shadow-sm"
                                                onClick={(e) => { e.stopPropagation(); onDelete(item); }}
                                                title="Delete permanently"
                                            >
                                                <Icon name="delete" size={12} />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                {filteredItems.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-text-muted italic">
                        No items found.
                    </div>
                )}
            </div>
        </div>
    );
};
