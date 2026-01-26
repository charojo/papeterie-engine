import React, { useState } from 'react';
import { SelectionTile } from '../../editor/components/SelectionTile';
import { NewSpriteForm } from './NewSpriteForm';
import { NewSceneForm } from './NewSceneForm';
import { GenerateSceneForm } from './GenerateSceneForm';

export function CreateView({ onCreated }) {
    const [selectedType, setSelectedType] = useState('scene-gen'); // 'sprite' | 'scene-upload' | 'scene-gen'

    return (
        <div className="bg-base" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '1.5rem', height: '100%', overflowY: 'auto' }}>

            {/* Selection Tiles */}
            <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'flex-start' }}>
                <SelectionTile
                    icon="generate"
                    title="Generate Scene"
                    selected={selectedType === 'scene-gen'}
                    onClick={() => setSelectedType('scene-gen')}
                    data-testid="create-option-generate-scene"
                />
                <SelectionTile
                    icon="scene"
                    title="Upload Scene"
                    selected={selectedType === 'scene-upload'}
                    onClick={() => setSelectedType('scene-upload')}
                    data-testid="create-option-upload-scene"
                />
                <SelectionTile
                    icon="sprites"
                    title="Upload Sprite"
                    selected={selectedType === 'sprite'}
                    onClick={() => setSelectedType('sprite')}
                    data-testid="create-option-upload-sprite"
                />
            </div>

            {/* Description & Form Area */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '800px' }}>
                <div className="card glass" style={{ padding: '1.5rem' }}>
                    {selectedType === 'sprite' && <NewSpriteForm onSuccess={(name) => onCreated('sprite', name)} />}
                    {selectedType === 'scene-upload' && <NewSceneForm onSuccess={(name) => onCreated('scene', name)} />}
                    {selectedType === 'scene-gen' && <GenerateSceneForm onSuccess={(name) => onCreated('scene', name)} />}
                </div>
            </div>
        </div>
    )
}
