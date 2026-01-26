import React, { useState } from 'react';
import { toast } from 'sonner';
import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';
import { FormRow } from '../../../ui/forms/FormRow';
import { Input } from '../../../ui/forms/Input';
import { API_BASE } from '../../../config';


export function NewSceneForm({ onSuccess }) {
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

        const promise = fetch(`${API_BASE}/scenes/upload`, { method: 'POST', body: formData })
            .then(async res => {
                if (!res.ok) throw new Error(await res.text());
                return res.json();
            })
            .then(async data => {
                await new Promise(r => setTimeout(r, 500));
                onSuccess(data.name);
            });

        toast.promise(promise, {
            loading: 'Uploading scene...',
            success: 'Scene uploaded successfully',
            error: (e) => `Upload failed: ${e.message}`
        });

        promise.finally(() => setLoading(false)).catch(() => { });
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <FormRow label="Scene Name" required htmlFor="scene-name">
                <Input
                    id="scene-name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. spooky_forest"
                    autoFocus
                />
            </FormRow>
            <FormRow label="Original Reference Image" required htmlFor="scene-file">
                <Input
                    id="scene-file"
                    type="file"
                    onChange={e => {
                        const file = e.target.files[0];
                        setFile(file);
                        if (file && !name) {
                            const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
                            setName(nameWithoutExt);
                        }
                    }}
                    accept="image/*"
                    className="cursor-pointer file:cursor-pointer"
                />
            </FormRow>
            <Button
                type="submit"
                variant="primary"
                isBlock
                data-testid="upload-scene-submit"
                loading={loading}
                icon="scene"
            >
                Enter Workshop
            </Button>
        </form>
    )
}
