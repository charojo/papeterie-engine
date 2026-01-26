import React, { useState, useEffect, useRef } from 'react';
import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';
import { Input } from '../../../ui/forms/Input';
import { useZoomableGrid } from '../../../hooks/useZoomableGrid';
import { ZoomControls } from '../../../components/ZoomControls';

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
    getRemoveTooltip = (item) => `Remove "${item?.name || 'item'}"`,
    gridStyle,
    itemStyle,
    enableZoom = false,
    overlayTitle = false,
    aspectRatio = '1/1'
}) => {
    const [search, setSearch] = useState('');
    const scrollContainerRef = useRef(null);
    const { zoom, setZoom, gridStyle: zoomGridStyle, minZoom, maxZoom } = useZoomableGrid({
        initialZoom: 250,
        containerRef: scrollContainerRef,
        enabled: enableZoom
    });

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

    const computedGridStyle = enableZoom ? {
        ...zoomGridStyle,
        ...gridStyle
    } : (gridStyle || {});

    // Default classes if no gridStyle/enableZoom (backwards compat if we want, but computedGridStep covers it if we default zoom)
    // Actually, if enableZoom is false, we want the old grid-cols classes?
    // The previous implementation used classes if gridStyle was null.
    // If enableZoom is false, computedGridStyle has gridStyle content.
    // So if computedGridStyle is empty/null, we use classes.
    const useGridClasses = !enableZoom && !gridStyle;

    return (
        <div className="flex flex-col h-full bg-bg-base overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-bg-surface-glass backdrop-blur-md sticky top-0 z-20">
                <h2 className="text-xl font-bold tracking-tight">{title}</h2>
                {headerMiddle && <div className="flex-1 px-8">{headerMiddle}</div>}
                <div className="flex items-center gap-3">
                    {enableZoom && (
                        <ZoomControls
                            zoom={zoom}
                            onChange={setZoom}
                            min={minZoom}
                            max={maxZoom}
                            className="mr-4"
                        />
                    )}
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

            <div
                ref={scrollContainerRef}
                className="flex-1 overflow-y-auto p-6"
            >
                <div
                    className={useGridClasses ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6" : "grid gap-6"}
                    style={computedGridStyle}
                >
                    {/* Create Card */}
                    <button
                        data-testid="create-item-button"
                        className={`flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-border/50 hover:border-primary hover:bg-bg-elevated transition-all group ${!enableZoom ? 'h-48' : ''}`}
                        style={enableZoom ? { aspectRatio } : undefined}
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
                        const itemName = getItemName(item);

                        return (
                            <div
                                key={itemName}
                                data-testid={`item-${itemName}`}
                                className={`group relative flex flex-col rounded-xl border border-border bg-bg-surface hover:border-primary hover:shadow-lg hover:shadow-primary transition-all overflow-hidden cursor-pointer ${disabled ? 'opacity-50 grayscale cursor-not-allowed' : ''} ${!enableZoom ? 'h-48' : ''}`}
                                onClick={() => handleItemClick(item)}
                                title={disabled ? getDisabledTooltip(item) : itemName}
                                style={{
                                    ...(enableZoom ? { aspectRatio } : {}),
                                    ...(itemStyle || {})
                                }}
                            >
                                {/* Content */}
                                {overlayTitle ? (
                                    <>
                                        {/* Full Image Background */}
                                        <div className="w-full h-full relative">
                                            {renderThumbnail && renderThumbnail(item)}

                                            {/* Overlay Title */}
                                            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-bg-glass via-bg-glass/80 to-transparent pt-8">
                                                <div className="flex items-center gap-2 text-text-main">
                                                    <Icon name={itemIcon} size={14} className="text-text-muted" />
                                                    <span className="font-medium text-sm truncate flex-1 shadow-black drop-shadow-md">
                                                        {itemName}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        {/* Standard Layout */}
                                        {renderThumbnail && (
                                            <div className="flex-1 flex items-center justify-center p-4 bg-bg-base overflow-hidden">
                                                {renderThumbnail(item)}
                                            </div>
                                        )}
                                        <div className="p-3 bg-bg-elevated border-t border-border/50 h-[60px] flex-shrink-0 flex flex-col justify-center">
                                            <div className="flex items-center gap-2">
                                                <Icon name={itemIcon} size={14} className="text-primary" />
                                                <span className="font-medium text-sm truncate flex-1">
                                                    {itemName}
                                                </span>
                                            </div>
                                            {getItemSubtitle(item) && (
                                                <div className="text-xxs text-text-muted mt-0.5 ml-5 truncate">
                                                    {getItemSubtitle(item)}
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}

                                {/* Actions (Hover only) - Same for both layouts */}
                                {hasActions && !disabled && (
                                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                        {showWorkshop && (
                                            <button
                                                className="p-1.5 rounded-full bg-bg-surface-glass backdrop-blur-sm border border-border text-text-muted hover:text-primary hover:border-primary transition-all shadow-sm"
                                                onClick={(e) => { e.stopPropagation(); onWorkshop(item); }}
                                                title="Open in Workshop"
                                            >
                                                <Icon name="optimize" size={12} />
                                            </button>
                                        )}
                                        {showRemove && (
                                            <button
                                                className="p-1.5 rounded-full bg-bg-surface-glass backdrop-blur-sm border border-border text-text-muted hover:text-danger hover:border-danger transition-all shadow-sm"
                                                onClick={(e) => { e.stopPropagation(); onRemove(item); }}
                                                title={getRemoveTooltip(item)}
                                            >
                                                <Icon name="close" size={12} />
                                            </button>
                                        )}
                                        {showDelete && (
                                            <button
                                                className="p-1.5 rounded-full bg-bg-surface-glass backdrop-blur-sm border border-border text-text-muted hover:text-danger hover:border-danger transition-all shadow-sm"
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
