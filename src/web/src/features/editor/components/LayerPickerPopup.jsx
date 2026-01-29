import React from 'react';
import { Icon } from '../../../ui/typography/Icon';
import { cn } from '../../../ui/core/cn';
import { createLogger } from '../../../utils/logger';

const logger = createLogger('LayerPickerPopup');

/**
 * LayerPickerPopup - A shared picker for disambiguating layers or selecting from a list.
 * 
 * Used for:
 * 1. Overlap disambiguation in TimelineEditor
 * 2. Hidden sprites selection in TimelineLane headers
 * 
 * @param {string} title - The header text for the popup
 * @param {Array} items - List of items to display. Each item should have at least:
 *    - key/id
 *    - sprite_name (or display name)
 *    - type ('base' | 'behavior' | etc.)
 * @param {Function} onSelect - Callback when an item is clicked
 * @param {Function} isSelected - Function to determine if an item is currently selected
 * @param {Object} style - Custom positioning styles
 * @param {string} className - Optional container overrides
 * @param {Function} onMouseEnter - Mouse events for hover tracking
 * @param {Function} onMouseLeave - Mouse events for hover tracking
 */
export function LayerPickerPopup({
    title,
    items = [],
    onSelect,
    isSelected = () => false,
    style = {},
    className = "",
    onMouseEnter,
    onMouseLeave
}) {
    React.useEffect(() => {
        if (items.length > 0) {
            logger.info(`Popup opened: "${title}" with ${items.length} items.`, {
                itemKeys: items.map(i => `${i.sprite?.sprite_name}:${i.type}:${i.behaviorIndex}`),
                fullItems: items
            });
        }
    }, [title, items]);

    return (
        <div
            className={cn(
                "flex flex-col bg-surface border border-border shadow-2xl rounded-lg p-1 z-[9999] opacity-100",
                className
            )}
            style={style}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            role="dialog"
            aria-label={title || "Layer Picker"}
        >
            {title && (
                <div className="text-[9px] uppercase tracking-wider text-text-muted font-bold mb-1 px-2 py-1 border-b border-border/50 bg-surface rounded-t opacity-100 sticky top-0 z-10">
                    {title}
                </div>
            )}
            <div className="flex flex-col gap-0.5 overflow-y-auto max-h-full custom-scrollbar pr-1">
                {items.map((item, idx) => {
                    const selected = isSelected(item);
                    // Extract behavior info - also support base layers if they have an index (e.g. initial location)
                    const behavior = (item.sprite?.behaviors && typeof item.behaviorIndex === 'number')
                        ? item.sprite.behaviors[item.behaviorIndex]
                        : null;

                    // Standardize display name - include behavior type if it exists
                    const spriteName = item.sprite?.sprite_name || item.sprite_name || item.name || `Item ${idx}`;

                    // Icon mapping
                    const iconName = (() => {
                        if (behavior) {
                            const type = behavior.type?.toLowerCase();
                            const mapped = {
                                'translate': 'location',
                                'drift': 'drift',
                                'oscillate': 'oscillate',
                                'pulse': 'pulse',
                                'background': 'background',
                                'sound': 'sound',
                                'location': 'location'
                            };
                            return mapped[type] || type || 'behavior';
                        }
                        if (item.type === 'base') return 'image';
                        return 'behavior';
                    })();

                    const displayName = behavior?.type
                        ? `${spriteName} (${behavior.type})`
                        : (item.type === 'base' ? `${spriteName} [Layer]` : spriteName);

                    return (
                        <button
                            key={item.key || item.id || `${displayName}-${idx}`}
                            className={cn(
                                "flex items-center gap-2 px-2 py-1.5 text-xs rounded transition-colors w-full text-left group",
                                selected
                                    ? "bg-primary text-white font-medium shadow-sm"
                                    : "hover:bg-primary-subtle hover:text-primary text-text-main"
                            )}
                            aria-pressed={selected}
                            aria-label={`Select ${displayName}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                const behavior = (item.sprite?.behaviors && typeof item.behaviorIndex === 'number')
                                    ? item.sprite.behaviors[item.behaviorIndex]
                                    : null;

                                const assetBase = window.API_BASE ? window.API_BASE.replace('/api', '/assets') : `${window.location.protocol}//${window.location.hostname}:8000/assets`;
                                const thumbnailSrc = item.sprite?.image_url
                                    ? `${assetBase}${item.sprite.image_url}`
                                    : (item.sprite?.sprite_name ? `${assetBase}/users/default/sprites/${item.sprite.sprite_name}/${item.sprite.sprite_name}.png` : null);

                                logger.info(`Selected Row - Name: "${displayName}", Icon: "${iconName}", Type: "${item.type}", Thumbnail: ${thumbnailSrc}, Behavior: ${behavior ? JSON.stringify(behavior) : 'N/A'}`, {
                                    item,
                                    behavior,
                                    thumbnailSrc,
                                    allItemsInPopup: items,
                                    allBehaviorsOnSprite: item.sprite?.behaviors
                                });
                                if (onSelect) onSelect(item);
                            }}
                        >
                            <div className={cn(
                                "w-4 h-4 flex-shrink-0 flex items-center justify-center rounded-sm",
                                selected ? "bg-white/10" : "bg-base shadow-inner border border-border/20"
                            )}>
                                <Icon
                                    name={iconName}
                                    size={14}
                                    className={selected ? "text-white opacity-100" : "text-text-muted group-hover:text-primary opacity-100"}
                                />
                            </div>
                            <span className="truncate flex-1">{displayName}</span>
                        </button>
                    );
                })}
            </div>
            {items.length === 0 && (
                <div className="p-3 text-center text-xs text-text-muted italic">
                    No items found
                </div>
            )}
        </div>
    );
}
