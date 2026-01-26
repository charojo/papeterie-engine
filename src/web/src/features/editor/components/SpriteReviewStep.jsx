import React, { useState, useEffect } from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';
import { API_BASE } from '../../../config';

/**
 * SpriteReviewStep - Image Workshop for reviewing detected sprites.
 * 
 * After uploading a scene image, this component calls the sprite detection API
 * and displays found sprites for user review. Users can delete unwanted sprites
 * or skip detection to use the original image only.
 */
export function SpriteReviewStep({ sceneName, onComplete, onSkip }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [original, setOriginal] = useState(null);
    const [sprites, setSprites] = useState([]);
    const [selectedForDeletion, setSelectedForDeletion] = useState(new Set());

    useEffect(() => {
        if (!sceneName) return;

        const detectSprites = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch(`${API_BASE}/scenes/${sceneName}/detect-sprites`, {
                    method: 'POST',
                    credentials: 'include',
                });
                if (!res.ok) {
                    throw new Error(await res.text());
                }
                const data = await res.json();
                setOriginal(data.original);
                setSprites(data.detected_sprites || []);
            } catch (e) {
                console.error('Sprite detection failed:', e);
                setError(e.message);
            } finally {
                setLoading(false);
            }
        };

        detectSprites();
    }, [sceneName]);

    const toggleDeletion = (spriteId) => {
        setSelectedForDeletion(prev => {
            const next = new Set(prev);
            if (next.has(spriteId)) {
                next.delete(spriteId);
            } else {
                next.add(spriteId);
            }
            return next;
        });
    };

    const handleProceed = () => {
        const keptSprites = sprites.filter(s => !selectedForDeletion.has(s.id));
        onComplete({
            original,
            sprites: keptSprites,
            deletedCount: selectedForDeletion.size,
        });
    };

    const handleSkip = () => {
        onSkip();
    };

    // Loading state - show as a centered dialog/popup
    if (loading) {
        return (
            <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50">
                <div className="dialog glass p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4">
                    <h2 className="text-lg font-semibold mb-4 text-center">Entering Workshop</h2>
                    <div className="flex flex-col items-center gap-4">
                        <Icon name="generate" className="animate-spin text-3xl text-primary" />
                        <p className="text-muted text-center">Detecting sprites in your image...</p>
                        <p className="text-xs text-muted text-center">Using free OpenCV analysis (no API cost)</p>
                    </div>
                </div>
            </div>
        );
    }

    // Error state - also show as a popup
    if (error) {
        return (
            <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50">
                <div className="dialog glass p-6 rounded-xl shadow-2xl max-w-sm w-full mx-4">
                    <h2 className="text-lg font-semibold mb-4 text-center">Entering Workshop</h2>
                    <div className="flex flex-col items-center gap-4">
                        <Icon name="warning" className="text-3xl text-warning" />
                        <p className="text-warning text-center">Detection failed: {error}</p>
                        <Button variant="secondary" onClick={handleSkip}>
                            Skip and open workshop
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="sprite-review-step flex flex-col gap-4 p-4 h-full">
            {/* Header - Scene Name + Image Workshop */}
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{sceneName} Image Workshop</h2>
                <span className="text-muted text-sm">
                    {sprites.length} sprite{sprites.length !== 1 ? 's' : ''} detected
                </span>
            </div>

            {/* Original Image Tile - styled like SelectionTile */}
            <div className="card glass selection-tile p-3 flex items-center gap-4" style={{ cursor: 'default' }}>
                {original?.thumbnail_base64 && (
                    <img
                        src={`data:image/png;base64,${original.thumbnail_base64}`}
                        alt="Original"
                        className="w-16 h-16 object-contain rounded"
                    />
                )}
                <div className="flex-1">
                    <h3 className="font-medium">Original Upload</h3>
                    <p className="text-xs text-muted">
                        {original?.width} × {original?.height}px — Always kept
                    </p>
                </div>
                <Icon name="check" className="text-success" />
            </div>

            {/* Sprites Grid - styled like selection tiles */}
            {sprites.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 flex-1 overflow-auto">
                    {sprites.map((sprite) => {
                        const isMarkedForDeletion = selectedForDeletion.has(sprite.id);
                        return (
                            <div
                                key={sprite.id}
                                className={`
                                    card glass selection-tile p-3 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all
                                    ${isMarkedForDeletion ? 'opacity-40 border-danger' : 'hover:border-accent'}
                                `}
                                onClick={() => toggleDeletion(sprite.id)}
                            >
                                <img
                                    src={`data:image/png;base64,${sprite.thumbnail_base64}`}
                                    alt={sprite.id}
                                    className="w-full h-20 object-contain"
                                />
                                <div className="flex items-center justify-between w-full">
                                    <span className="text-xs text-muted truncate">
                                        {sprite.bbox.width}×{sprite.bbox.height}
                                    </span>
                                    {isMarkedForDeletion ? (
                                        <Icon name="trash" className="text-danger text-sm" />
                                    ) : (
                                        <Icon name="check" className="text-success text-sm" />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-muted">
                    <Icon name="image" className="text-4xl mb-2 opacity-50" />
                    <p>No separate sprites detected.</p>
                    <p className="text-xs">Proceed with the original image or try optimizing later.</p>
                </div>
            )}

            {/* Hint */}
            <p className="text-xs text-muted text-center">
                Click on a sprite to mark it for deletion. The original image is always kept.
            </p>

            {/* Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
                <Button variant="ghost" onClick={handleSkip} data-testid="sprite-review-skip">
                    <Icon name="close" className="mr-1" />
                    Skip (use original only)
                </Button>
                <Button variant="primary" onClick={handleProceed} data-testid="sprite-review-proceed">
                    <Icon name="check" className="mr-1" />
                    Proceed{selectedForDeletion.size > 0 ? ` (−${selectedForDeletion.size})` : ''}
                </Button>
            </div>
        </div>
    );
}
