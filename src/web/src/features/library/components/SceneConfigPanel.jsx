import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { Input } from '../../../ui/forms/Input';
import { Icon } from '../../../ui/typography/Icon';
import { SpriteListEditor } from '../../editor/components/SpriteListEditor';
import { PropertyInspector } from '../../editor/components/PropertyInspector';
import { SmartConfigViewer } from '../../settings/components/SmartConfigViewer';

export function SceneConfigPanel({
    asset,
    activeTab,
    handleTabChange,
    configData,
    selectedImage,
    selectedSprites,
    selectedKeyframe,
    currentTime,
    telemetry,
    detailsMode,
    setDetailsMode,
    debugOverlayMode,
    setDebugOverlayMode,
    layerVisibility,
    toggleLayerVisibility,
    handleRemoveLayer,
    handleSpriteSelectedWithTimelineSync,
    onOpenSprite,
    handleBehaviorSelect,
    handleEventsChange,
    behaviorGuidance,
    handleLayerUpdate,
    handleClearSelection,
    activeLayer,
    handleLayerUpdateFromInspector,
    visualPrompt,
    setVisualPrompt,
    handleOptimize,
    isOptimizing,
    configScrollRef,
    setInputContext
}) {
    return (
        <div className="scene-detail-config-wrapper flex flex-col h-full">
            <div className="scene-detail-visualize-section p-2 border-b border-muted bg-surface-alt">
                <div className="ai-prompt-container">
                    <div className="relative flex gap-2 items-center">
                        <Input
                            className={`flex-1 ${isOptimizing ? 'pr-10' : ''}`}
                            placeholder="e.g., 'Make the trees sway gently...' (Enter to apply)"
                            value={visualPrompt}
                            onChange={e => setVisualPrompt(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !isOptimizing && (visualPrompt?.trim())) {
                                    handleOptimize();
                                }
                            }}
                            title="Visualize changes with AI. Press Enter to apply."
                            disabled={isOptimizing}
                        />
                        {isOptimizing && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-primary">
                                <Icon name="optimize" className="animate-spin" size={18} />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="tab-container tab-container-flush flex-none border-b border-border bg-surface-alt/50">
                <Button
                    variant="ghost"
                    isTab
                    active={activeTab === 'sprites'}
                    onClick={() => handleTabChange('sprites')}
                    className={activeTab === 'sprites' ? "border-b-2 border-primary rounded-none text-primary" : "rounded-none"}
                >
                    Sprites
                </Button>
                <Button
                    variant="ghost"
                    isTab
                    active={activeTab === 'properties'}
                    onClick={() => handleTabChange('properties')}
                    className={activeTab === 'properties' ? "border-b-2 border-primary rounded-none text-primary" : "rounded-none"}
                >
                    Properties
                </Button>
                <Button
                    variant="ghost"
                    isTab
                    active={activeTab === 'json'}
                    onClick={() => handleTabChange('json')}
                    className={activeTab === 'json' ? "border-b-2 border-primary rounded-none text-primary" : "rounded-none"}
                >
                    Config
                </Button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
                {activeTab === 'sprites' && (
                    <div
                        className="h-full"
                        onMouseEnter={() => setInputContext('list')}
                        onMouseLeave={() => setInputContext('vis')}
                    >
                        <SpriteListEditor
                            type="scene"
                            asset={asset}
                            selectedSprite={selectedImage}
                            selectedSprites={selectedSprites}
                            selectedBehaviorIndex={selectedKeyframe?.spriteName === selectedImage ? selectedKeyframe.behaviorIndex : null}
                            onSpriteSelected={handleSpriteSelectedWithTimelineSync}
                            onOpenSprite={onOpenSprite}
                            onBehaviorSelect={handleBehaviorSelect}
                            layerVisibility={layerVisibility}
                            onToggleVisibility={toggleLayerVisibility}
                            onRemoveSprite={handleRemoveLayer}
                            onBehaviorsChange={handleEventsChange}
                            behaviorGuidance={behaviorGuidance}
                            currentTime={currentTime}
                            telemetry={telemetry}
                            showTelemetry={detailsMode === 'on'}
                            onLayerUpdate={handleLayerUpdate}
                        />
                        {selectedSprites?.length > 0 && (
                            <div className="flex flex-col border-t border-muted bg-surface-alt p-1">
                                <Button
                                    variant={selectedSprites?.length > 1 ? 'primary' : 'secondary'}
                                    size="sm"
                                    isBlock
                                    onClick={handleClearSelection}
                                    title={selectedSprites?.length > 1 ? "Lock in the current selection order and clear selection" : ""}
                                    icon={selectedSprites.length > 1 ? "check" : "close"}
                                >
                                    {selectedSprites.length > 1 ? 'Set Order' : 'Clear Selection'}
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'properties' && (
                    <PropertyInspector
                        layer={activeLayer}
                        onUpdate={handleLayerUpdateFromInspector}
                        onRemove={(name) => handleRemoveLayer(name, handleClearSelection)}
                        selectedImage={selectedImage}
                    />
                )}

                {activeTab === 'json' && (
                    <div className="flex-1 min-h-0 flex flex-col">
                        <div className="p-4 flex-1 overflow-y-auto" ref={configScrollRef}>
                            <SmartConfigViewer
                                configData={configData}
                                selectedImage={selectedImage}
                                type="scene"
                                scrollContainerRef={configScrollRef}
                                onSelect={handleSpriteSelectedWithTimelineSync}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Footer: Debug Controls */}
            <div className="flex flex-col border-t border-muted bg-surface flex-none">
                <div
                    role="button"
                    tabIndex={0}
                    className="flex items-center justify-between px-2 py-1 text-xxs font-semibold uppercase tracking-wider text-subtle cursor-pointer hover:bg-surface-hover transition-colors w-full border-none bg-transparent"
                    onClick={() => setDetailsMode(prev => prev === 'on' ? 'off' : 'on')}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDetailsMode(prev => prev === 'on' ? 'off' : 'on'); } }}
                    title="Click to toggle details"
                >
                    <span>Details</span>
                    <div className="flex gap-1 items-center">
                        {['on', 'off'].map(mode => (
                            <Button
                                key={mode}
                                variant={detailsMode === mode ? 'primary' : 'ghost'}
                                size="xs"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setDetailsMode(prev => (prev === mode && mode === 'on' ? 'off' : mode));
                                }}
                                title={`Toggle details columns ${mode}`}
                                className="capitalize"
                            >
                                {mode}
                            </Button>
                        ))}
                    </div>
                </div>
                <div
                    role="button"
                    tabIndex={0}
                    className="flex items-center justify-between px-2 py-1 text-xxs font-semibold uppercase tracking-wider text-subtle cursor-pointer hover:bg-surface-hover transition-colors w-full border-none bg-transparent"
                    onClick={() => setDebugOverlayMode(prev => prev === 'on' ? 'off' : 'on')}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDebugOverlayMode(prev => prev === 'on' ? 'off' : 'on'); } }}
                    title="Click to toggle overlay"
                >
                    <span>Overlay</span>
                    <div className="flex gap-1 items-center">
                        {['on', 'off'].map(mode => (
                            <Button
                                key={mode}
                                variant={debugOverlayMode === mode ? 'primary' : 'ghost'}
                                size="xs"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setDebugOverlayMode(prev => (prev === mode && mode === 'on' ? 'off' : mode));
                                }}
                                title={mode}
                                className="capitalize"
                            >
                                {mode}
                            </Button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
