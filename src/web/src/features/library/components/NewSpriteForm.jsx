import React, { useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';
import { FormRow } from '../../../ui/forms/FormRow';
import { Input } from '../../../ui/forms/Input';
import { API_BASE } from '../../../config';


export function NewSpriteForm({ onSuccess, onCancel }) {
    const [name, setName] = useState('');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file || !name) {
            toast.error("Missing Information", { description: "Please provide both a name and an image." });
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('name', name);
        formData.append('file', file);

        const promise = fetch(`${API_BASE}/sprites/upload`, { method: 'POST', body: formData })
            .then(async res => {
                if (!res.ok) throw new Error(await res.text());
                return res.json();
            })
            .then(async data => {
                await new Promise(r => setTimeout(r, 500));
                onSuccess(data.name);
                return data.name;
            });

        toast.promise(promise, {
            loading: 'Creating sprite...',
            success: (name) => `Sprite '${name}' created successfully`,
            error: (err) => `Failed to create sprite: ${err.message}`
        });

        promise.finally(() => setLoading(false));
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <FormRow label="Sprite Name" required htmlFor="sprite-name">
                <Input
                    id="sprite-name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. mythical_dragon"
                    autoFocus
                />
            </FormRow>
            <FormRow label="Source Image (PNG)" required htmlFor="sprite-file">
                <Input
                    id="sprite-file"
                    type="file"
                    onChange={e => {
                        const file = e.target.files[0];
                        setFile(file);
                        if (file && !name) {
                            const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
                            setName(nameWithoutExt);
                        }
                    }}
                    accept="image/png"
                    className="cursor-pointer file:cursor-pointer"
                />
            </FormRow>
            <div className="flex gap-2">
                <Button
                    type="submit"
                    variant="primary"
                    loading={loading}
                    icon="image"
                    className="flex-1"
                >
                    Create Sprite
                </Button>
                {onCancel && (
                    <Button
                        variant="secondary"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </Button>
                )}
            </div>
        </form>
    )
}
