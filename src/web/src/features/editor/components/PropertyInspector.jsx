import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';
import { Input } from '../../../ui/forms/Input';
import { Select } from '../../../ui/forms/Select';
import { Checkbox } from '../../../ui/forms/Checkbox';
import { FormRow } from '../../../ui/forms/FormRow';
import { PropertyGroup } from './PropertyField';
import './PropertyInspector.css';

// --- Schema Helpers (Internal or move to dedicated file if large) ---



// --- Components ---


// Helper components removed in favor of direct primitive usage


// --- Main Inspector ---

export function PropertyInspector({
    layer,
    onUpdate,
    onRemove
}) {

    if (!layer) {
        return (
            <div className="p-4 text-center text-text-muted">
                <p>Select an asset to view properties</p>
            </div>
        );
    }

    const handleChange = (key, value) => {
        onUpdate(layer.sprite_name, { [key]: value });
    };

    const handleBehaviorChange = (index, key, value) => {
        const newBehaviors = [...(layer.behaviors || [])];
        if (newBehaviors[index]) {
            newBehaviors[index] = { ...newBehaviors[index], [key]: value };
            onUpdate(layer.sprite_name, { behaviors: newBehaviors });
        }
    };

    return (
        <div className="property-inspector p-4 overflow-y-auto h-full bg-bg-surface border-l border-border">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-text-main truncate" title={layer.sprite_name}>
                    {layer.sprite_name}
                </h3>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:text-danger hover:bg-danger-muted"
                    onClick={() => onRemove(layer.sprite_name)}
                    title="Remove from Scene"
                    icon="delete"
                />
            </div>

            <PropertyGroup title="Transform">
                <div className="grid grid-cols-2 gap-2">
                    <FormRow label="X Offset">
                        <Input
                            type="number"
                            value={layer.x_offset}
                            onChange={(e) => handleChange('x_offset', parseFloat(e.target.value))}
                            aria-label="X Offset"
                        />
                    </FormRow>
                    <FormRow label="Y Offset">
                        <Input
                            type="number"
                            value={layer.y_offset}
                            onChange={(e) => handleChange('y_offset', parseFloat(e.target.value))}
                            aria-label="Y Offset"
                        />
                    </FormRow>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <FormRow label="Scale">
                        <Input
                            type="number"
                            value={layer.scale ?? 1}
                            onChange={(e) => handleChange('scale', parseFloat(e.target.value))}
                            step={0.1}
                            aria-label="Scale"
                        />
                    </FormRow>
                    <FormRow label="Rotation">
                        <Input
                            type="number"
                            value={layer.rotation ?? 0}
                            onChange={(e) => handleChange('rotation', parseFloat(e.target.value))}
                            aria-label="Rotation"
                        />
                    </FormRow>
                </div>
                <FormRow label="Z Depth">
                    <Input
                        type="number"
                        value={layer.z_depth ?? 0}
                        onChange={(e) => handleChange('z_depth', parseFloat(e.target.value))}
                        step={1}
                        aria-label="Z Depth"
                    />
                </FormRow>
                <div className="flex items-center gap-2 pt-2">
                    <Checkbox
                        id="prop-visible"
                        checked={!!layer.visible}
                        onCheckedChange={(checked) => handleChange('visible', checked)}
                    />
                    <label htmlFor="prop-visible" className="text-sm font-medium text-text-main cursor-pointer select-none">
                        Visible
                    </label>
                </div>
            </PropertyGroup>

            <PropertyGroup title="Behaviors">
                {(layer.behaviors || []).map((behavior, idx) => (
                    <div key={idx} className="bg-bg-elevated p-3 rounded-md mb-3 border border-border">
                        <div className="flex justify-between items-center mb-2 pb-2 border-b border-border-muted">
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${behavior.enabled !== false ? 'bg-success' : 'bg-text-muted'}`}></span>
                                <span className="font-semibold text-sm capitalize">{behavior.type}</span>
                            </div>
                            <Checkbox
                                checked={behavior.enabled !== false}
                                onCheckedChange={(checked) => handleBehaviorChange(idx, 'enabled', checked)}
                            />
                        </div>

                        {behavior.type !== 'background' && (
                            <FormRow label="Time Offset">
                                <Input
                                    type="number"
                                    value={behavior.time_offset ?? 0}
                                    onChange={(e) => handleBehaviorChange(idx, 'time_offset', parseFloat(e.target.value))}
                                    step={0.1}
                                    aria-label="Time Offset"
                                />
                            </FormRow>
                        )}

                        {behavior.type === 'oscillate' && (
                            <div className="grid grid-cols-2 gap-2">
                                <FormRow label="Frequency">
                                    <Input
                                        type="number"
                                        value={behavior.frequency}
                                        onChange={(e) => handleBehaviorChange(idx, 'frequency', parseFloat(e.target.value))}
                                        step={0.1}
                                        aria-label="Frequency"
                                    />
                                </FormRow>
                                <FormRow label="Amplitude">
                                    <Input
                                        type="number"
                                        value={behavior.amplitude}
                                        onChange={(e) => handleBehaviorChange(idx, 'amplitude', parseFloat(e.target.value))}
                                        aria-label="Amplitude"
                                    />
                                </FormRow>
                            </div>
                        )}
                        {behavior.type === 'drift' && (
                            <div className="grid grid-cols-2 gap-2">
                                <FormRow label="Velocity">
                                    <Input
                                        type="number"
                                        value={behavior.velocity}
                                        onChange={(e) => handleBehaviorChange(idx, 'velocity', parseFloat(e.target.value))}
                                        aria-label="Velocity"
                                    />
                                </FormRow>
                                <FormRow label="Cap">
                                    <Select
                                        value={behavior.cap_behavior}
                                        onChange={(e) => handleBehaviorChange(idx, 'cap_behavior', e.target.value)}
                                        aria-label="Cap"
                                    >
                                        {['stop', 'bounce', 'loop'].map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </Select>
                                </FormRow>
                            </div>
                        )}
                        {/* Add other behavior types here as needed */}
                        {behavior.type === 'pulse' && (
                            <div className="grid grid-cols-2 gap-2">
                                <FormRow label="Freq">
                                    <Input
                                        type="number"
                                        value={behavior.frequency}
                                        onChange={(e) => handleBehaviorChange(idx, 'frequency', parseFloat(e.target.value))}
                                        aria-label="Freq"
                                    />
                                </FormRow>
                                <FormRow label="Min">
                                    <Input
                                        type="number"
                                        value={behavior.min_value}
                                        onChange={(e) => handleBehaviorChange(idx, 'min_value', parseFloat(e.target.value))}
                                        step={0.1}
                                        max={1}
                                        min={0}
                                        aria-label="Min"
                                    />
                                </FormRow>
                            </div>
                        )}
                    </div>
                ))}
                {(layer.behaviors || []).length === 0 && (
                    <div className="text-center text-xs text-text-muted italic py-2">
                        No active behaviors
                    </div>
                )}
            </PropertyGroup>
        </div>
    );
}
