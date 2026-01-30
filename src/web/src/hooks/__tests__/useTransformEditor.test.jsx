import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTransformEditor } from '../useTransformEditor';
import { toast } from 'sonner';

// Mock dependencies
vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn()
    }
}));

vi.mock('../../utils/Commands', () => ({
    UpdateConfigCommand: class {
        constructor(type, name, oldConfig, newConfig) {
            this.type = type;
            this.name = name;
            this.newConfig = newConfig;
            this.execute = vi.fn();
        }
    }
}));

global.fetch = vi.fn();

describe('useTransformEditor', () => {
    const mockAsset = {
        name: 'test-scene',
        config: {
            layers: [
                {
                    sprite_name: 'sprite1',
                    x_offset: 100,
                    y_offset: 100,
                    rotation: 0,
                    scale: 1,
                    behaviors: []
                }
            ]
        }
    };
    const mockRefresh = vi.fn();
    const mockExecuteCommand = vi.fn();

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        fetch.mockResolvedValue({
            ok: true,
            json: () => Promise.resolve({})
        });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('handles position change without command manager (direct fetch)', async () => {
        const { result } = renderHook(() => useTransformEditor(mockAsset, mockRefresh, null));

        await act(async () => {
            result.current.handleSpritePositionChanged('sprite1', 200, 200, 0);
            vi.advanceTimersByTime(500);
            await Promise.resolve(); // Allow fetch promise to kick off
        });

        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining('/scenes/test-scene/config'),
            expect.objectContaining({
                method: 'PUT',
                body: expect.stringMatching(/"type":"location","x":200/)
            })
        );
        expect(mockRefresh).toHaveBeenCalled();
        expect(toast.success).toHaveBeenCalled();
    });

    it('handles position change with command manager', async () => {
        const { result } = renderHook(() => useTransformEditor(mockAsset, mockRefresh, mockExecuteCommand));

        await act(async () => {
            result.current.handleSpritePositionChanged('sprite1', 300, 300, 0);
            vi.advanceTimersByTime(500);
            await Promise.resolve();
        });

        expect(mockExecuteCommand).toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
    });

    it('creates keyframe for position change when time > 0', async () => {
        const { result } = renderHook(() => useTransformEditor(mockAsset, mockRefresh, mockExecuteCommand));

        await act(async () => {
            result.current.handleSpritePositionChanged('sprite1', 400, 400, 2.5);
            vi.advanceTimersByTime(500);
            await Promise.resolve();
        });

        // Verify the command argument contains the new keyframe
        const commandCall = mockExecuteCommand.mock.calls[0][0];
        const updatedLayer = commandCall.newConfig.layers[0];
        const keyframe = updatedLayer.behaviors.find(b => b.time_offset === 2.5);

        expect(keyframe).toBeDefined();
        expect(keyframe).toMatchObject({
            type: 'location',
            x: 400,
            y: 400,
            time_offset: 2.5
        });
    });

    it('handles rotation change', async () => {
        const { result } = renderHook(() => useTransformEditor(mockAsset, mockRefresh, null));

        await act(async () => {
            result.current.handleSpriteRotationChanged('sprite1', 90, 0);
            vi.advanceTimersByTime(500);
            await Promise.resolve();
        });

        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining('/scenes/test-scene/config'),
            expect.objectContaining({
                method: 'PUT',
                body: expect.stringContaining('"rotation":90')
            })
        );
        expect(toast.success).not.toHaveBeenCalled(); // No toast for rotation in code
    });

    it('handles scale change', async () => {
        const { result } = renderHook(() => useTransformEditor(mockAsset, mockRefresh, null));

        await act(async () => {
            result.current.handleSpriteScaleChanged('sprite1', 2.0, 0);
            vi.advanceTimersByTime(500);
            await Promise.resolve();
        });

        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining('/scenes/test-scene/config'),
            expect.objectContaining({
                method: 'PUT',
                body: expect.stringContaining('"scale":2')
            })
        );
        expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('Updated base scale'));
    });

    it('handles keyframe move', async () => {
        const assetWithKeyframe = {
            ...mockAsset,
            config: {
                layers: [{
                    sprite_name: 'sprite1',
                    behaviors: [{ type: 'location', time_offset: 1.0, x: 50, y: 50 }]
                }]
            }
        };
        const { result } = renderHook(() => useTransformEditor(assetWithKeyframe, mockRefresh, null));

        await act(async () => {
            // commit=true to trigger save
            await result.current.handleKeyframeMove('sprite1', 0, 2.0, true);
        });

        expect(fetch).toHaveBeenCalled();
        const callBody = JSON.parse(fetch.mock.calls[0][1].body);
        expect(callBody.layers[0].behaviors[0].time_offset).toBe(2.0);
        expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('Moved keyframe'));
    });

    it('performs optimistic updates during drag (commit=false)', async () => {
        const mockUpdateAssetLocal = vi.fn();
        const assetWithKeyframe = {
            ...mockAsset,
            config: {
                layers: [{
                    sprite_name: 'sprite1',
                    behaviors: [{ type: 'location', time_offset: 1.0, x: 50, y: 50 }]
                }]
            }
        };
        const { result } = renderHook(() => useTransformEditor(assetWithKeyframe, mockRefresh, null, mockUpdateAssetLocal));

        act(() => {
            const index = result.current.handleKeyframeMove('sprite1', 0, 1.5, false);
            expect(index).toBe(0); // Index shouldn't change without commit (no sort)
        });

        expect(mockUpdateAssetLocal).toHaveBeenCalledWith(
            'scene',
            'test-scene',
            expect.objectContaining({
                layers: [expect.objectContaining({
                    behaviors: [expect.objectContaining({ time_offset: 1.5 })]
                })]
            }),
            expect.objectContaining({
                action: 'move-drag',
                layer: 'sprite1',
                t: '1.50'
            })
        );
        expect(fetch).not.toHaveBeenCalled();
    });

    it('returns new index after sorting on commit', async () => {
        const mockUpdateAssetLocal = vi.fn();
        const assetWithMultipleKeyframes = {
            ...mockAsset,
            config: {
                layers: [{
                    sprite_name: 'sprite1',
                    behaviors: [
                        { type: 'location', time_offset: 1.0, id: 'A' },
                        { type: 'location', time_offset: 3.0, id: 'B' }
                    ]
                }]
            }
        };
        const { result } = renderHook(() => useTransformEditor(assetWithMultipleKeyframes, mockRefresh, null, mockUpdateAssetLocal));

        // Move B (index 1) to time 0.5 (should become index 0)
        let newIndex;
        await act(async () => {
            newIndex = result.current.handleKeyframeMove('sprite1', 1, 0.5, true);
        });

        expect(newIndex).toBe(0);
        expect(mockUpdateAssetLocal).toHaveBeenCalledWith(
            'scene',
            'test-scene',
            expect.objectContaining({
                layers: [expect.objectContaining({
                    behaviors: [
                        expect.objectContaining({ id: 'B', time_offset: 0.5 }),
                        expect.objectContaining({ id: 'A', time_offset: 1.0 })
                    ]
                })]
            }),
            expect.objectContaining({
                action: 'move-commit',
                layer: 'sprite1',
                t: '0.50'
            })
        );
    });

    it('handles keyframe delete', async () => {
        const assetWithKeyframe = {
            ...mockAsset,
            config: {
                layers: [{
                    sprite_name: 'sprite1',
                    behaviors: [{ type: 'location', time_offset: 1.0 }]
                }]
            }
        };

        // Mock confirm to return true
        vi.spyOn(window, 'confirm').mockImplementation(() => true);

        const { result } = renderHook(() => useTransformEditor(assetWithKeyframe, mockRefresh, null));

        await act(async () => {
            await result.current.handleKeyframeDelete('sprite1', 0);
        });

        expect(fetch).toHaveBeenCalled();
        const callBody = JSON.parse(fetch.mock.calls[0][1].body);
        expect(callBody.layers[0].behaviors).toHaveLength(0);
        expect(toast.success).toHaveBeenCalledWith(expect.stringContaining('Deleted keyframe'));
    });

    it('handles missing layer errors gracefully', async () => {
        const { result } = renderHook(() => useTransformEditor(mockAsset, mockRefresh, null));

        await act(async () => {
            result.current.handleSpritePositionChanged('non-existent', 0, 0, 0);
            vi.advanceTimersByTime(500);
            await Promise.resolve();
        });

        expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Layer non-existent not found'));
    });
});
