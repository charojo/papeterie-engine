import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { createLogger } from '../../../utils/logger';

const log = createLogger('StageOverlays');

export function StageOverlays({
    selectedSprite,
    spriteToolbar,
    containerRef,
    onAddBehavior,
    onSpriteRotationChanged,
    localRotation,
    setLocalRotation,
    scene,
    currentTime,
    theatreRef,
    onToggleSpriteVisibility,
    isSpriteVisible,
    isCropMode,
    setIsCropMode,
    onRemoveSprite,
    onSave,
    hasChanges
}) {
    const { ref: spriteToolbarRef, position: spriteToolbarPos, startDrag: startSpriteDrag } = spriteToolbar;

    const updateTheatreRotation = (deg) => {
        if (theatreRef.current && selectedSprite) {
            const layer = theatreRef.current.layersByName.get(selectedSprite);
            if (layer) {
                layer.setRotation(deg, currentTime || 0);
            }
        }
    };

    return (
        <div
            ref={spriteToolbarRef}
            className="sprite-toolbar-container"
            style={{
                bottom: spriteToolbarPos ? undefined : 20,
                top: spriteToolbarPos ? spriteToolbarPos.y : undefined,
                left: spriteToolbarPos ? spriteToolbarPos.x : undefined,
                right: spriteToolbarPos ? undefined : 20
            }}
        >
            {selectedSprite && (
                <div className="theatre-toolbar theatre-toolbar-horizontal">
                    <div
                        className="toolbar-drag-handle"
                        onMouseDown={(e) => startSpriteDrag(e, spriteToolbarRef.current, containerRef.current)}
                        title="Drag to move toolbar"
                    />

                    {onAddBehavior && (
                        <Button
                            variant="icon"
                            size="sm"
                            onClick={onAddBehavior}
                            title="Add Behavior"
                            icon="add"
                        />
                    )}

                    <div className="theatre-toolbar-divider theatre-toolbar-divider-h" />

                    {onSpriteRotationChanged && (
                        <div className="rotation-control">
                            <Button
                                variant="icon"
                                size="sm"
                                onClick={() => {
                                    let nextRot = (localRotation + 90);
                                    if (nextRot > 180) nextRot -= 360;

                                    const layer = scene.layers.find(l => l.sprite_name === selectedSprite);
                                    const loc = (layer?.behaviors || []).find(b => b.type === 'location' && b.time_offset !== undefined && Math.abs(b.time_offset - (currentTime || 0)) < 0.2);
                                    const targetDesc = loc ? `Behavior at ${loc.time_offset} s` : "Base Rotation";

                                    log.debug(`Rotating sprite ${selectedSprite} (${targetDesc}) by 90° to ${nextRot}°`);
                                    setLocalRotation(nextRot);
                                    updateTheatreRotation(nextRot);
                                    onSpriteRotationChanged(selectedSprite, nextRot, currentTime || 0);
                                }}
                                title="Click to rotate 90°"
                                icon="rotate"
                            />
                            <input
                                type="range"
                                min="-180"
                                max="180"
                                value={localRotation}
                                onChange={(e) => {
                                    const val = parseFloat(e.target.value);
                                    setLocalRotation(val);
                                    updateTheatreRotation(val);
                                }}
                                onMouseUp={() => {
                                    onSpriteRotationChanged(selectedSprite, localRotation, currentTime || 0);
                                }}
                                onTouchEnd={() => {
                                    onSpriteRotationChanged(selectedSprite, localRotation, currentTime || 0);
                                }}
                                onKeyUp={() => {
                                    onSpriteRotationChanged(selectedSprite, localRotation, currentTime || 0);
                                }}
                                className="rotation-slider"
                                title="Rotate Sprite"
                            />
                        </div>
                    )}

                    <div className="theatre-toolbar-divider theatre-toolbar-divider-h" />

                    {onToggleSpriteVisibility && (
                        <Button
                            variant="icon"
                            size="sm"
                            onClick={onToggleSpriteVisibility}
                            title={isSpriteVisible ? "Hide Sprite" : "Show Sprite"}
                            active={isSpriteVisible}
                            style={{ opacity: isSpriteVisible ? 1 : 0.5 }}
                            icon={isSpriteVisible ? "visible" : "hidden"}
                        />
                    )}

                    <Button
                        variant="icon"
                        size="sm"
                        active={isCropMode}
                        title={isCropMode ? "Exit Crop Mode" : "Crop Sprite"}
                        onClick={() => {
                            const newMode = !isCropMode;
                            setIsCropMode(newMode);
                            if (theatreRef.current) theatreRef.current.setCropMode(newMode);
                        }}
                        icon="crop"
                    />

                    {onRemoveSprite && (
                        <Button
                            variant="icon"
                            size="sm"
                            onClick={onRemoveSprite}
                            title="Remove from Scene"
                            icon="close"
                        />
                    )}

                    {onSave && (
                        <>
                            <div className="theatre-toolbar-divider theatre-toolbar-divider-h" />
                            <Button
                                variant="icon"
                                size="sm"
                                onClick={hasChanges ? onSave : undefined}
                                title={hasChanges ? "Save Changes" : "No Changes to Save"}
                                disabled={!hasChanges}
                                icon="save"
                            />
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
