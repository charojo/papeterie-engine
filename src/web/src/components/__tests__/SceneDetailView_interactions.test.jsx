import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SceneDetailView } from '../SceneDetailView';

// Mock dependencies
vi.mock('../AssetDetailLayout', () => ({
    AssetDetailLayout: ({ visualContent, configContent }) => (
        <div data-testid="detail-layout">
            <div data-testid="detail-visual">{visualContent}</div>
            <div data-testid="detail-config">{configContent}</div>
        </div>
    )
}));

vi.mock('../Icon', () => ({
    Icon: ({ name }) => <span>{name}</span>
}));

vi.mock('../ImageViewer', () => ({
    ImageViewer: () => <div data-testid="image-viewer">ImageViewer</div>
}));

vi.mock('../TimelineEditor', () => ({
    TimelineEditor: ({ onKeyframeSelect, selectedKeyframe }) => (
        <div data-testid="timeline-editor">
            <button
                data-testid="select-keyframe-btn"
                onClick={() => onKeyframeSelect('dragon', 0, 0)}
            >
                Select Keyframe
            </button>
            {selectedKeyframe && (
                <div data-testid="selected-keyframe-info">
                    Selected: {selectedKeyframe.spriteName}:{selectedKeyframe.behaviorIndex}
                </div>
            )}
        </div>
    )
}));

vi.mock('../TheatreStage', () => ({
    TheatreStage: () => <div data-testid="theatre-stage">TheatreStage</div>
}));

vi.mock('../BehaviorEditor', () => ({
    BehaviorEditor: () => <div data-testid="behavior-editor">BehaviorEditor</div>
}));

vi.mock('../SpriteListEditor', () => ({
    SpriteListEditor: () => <div data-testid="sprite-list-editor">SpriteListEditor</div>
}));

vi.mock('../DeleteConfirmationDialog', () => ({
    DeleteConfirmationDialog: () => null
}));

vi.mock('sonner', () => ({
    Toaster: () => null,
    toast: {
        error: vi.fn(),
        success: vi.fn(),
        info: vi.fn(),
        warning: vi.fn()
    }
}));

// Mock window.confirm
window.confirm = vi.fn(() => true);

// Mock scrollIntoView
window.HTMLElement.prototype.scrollIntoView = vi.fn();

const TestWrapper = ({ props }) => {
    const [_contextualActions, setContextualActions] = useState(null);
    return <SceneDetailView {...props} setContextualActions={setContextualActions} />;
};

describe('SceneDetailView Interactions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        global.fetch = vi.fn().mockImplementation(() => Promise.resolve({
            ok: true,
            json: async () => ({})
        }));
    });

    it('deletes selected keyframe when Delete key is pressed', async () => {
        const mockScene = {
            name: 'scene1',
            config: {
                layers: [
                    {
                        sprite_name: 'dragon',
                        behaviors: [
                            { type: 'oscillate', time_offset: 0 } // index 0
                        ]
                    }
                ]
            },
            used_sprites: ['dragon']
        };
        const refreshMock = vi.fn();

        await act(async () => {
            render(<TestWrapper props={{ asset: mockScene, refresh: refreshMock }} />);
        });

        // 1. Select the keyframe using the mock button in TimelineEditor
        const selectBtn = screen.getByTestId('select-keyframe-btn');
        await act(async () => {
            fireEvent.click(selectBtn);
        });

        // Verify selection state is reflected (optional, but good for debugging)
        expect(screen.getByTestId('selected-keyframe-info')).toHaveTextContent('Selected: dragon:0');

        // 2. Press Delete key
        await act(async () => {
            fireEvent.keyDown(window, { key: 'Delete' });
        });

        // 3. Expect fetch to be called with updated config (empty behaviors)
        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/scenes/scene1/config'),
                expect.objectContaining({
                    method: 'PUT',
                    body: expect.stringMatching(/"behaviors":\[\]/) // behaviors should be empty
                })
            );
        });
    });

    it('deletes selected keyframe when Backspace key is pressed', async () => {
        const mockScene = {
            name: 'scene1',
            config: {
                layers: [
                    {
                        sprite_name: 'dragon',
                        behaviors: [
                            { type: 'oscillate', time_offset: 0 } // index 0
                        ]
                    }
                ]
            },
            used_sprites: ['dragon']
        };
        const refreshMock = vi.fn();

        await act(async () => {
            render(<TestWrapper props={{ asset: mockScene, refresh: refreshMock }} />);
        });

        const selectBtn = screen.getByTestId('select-keyframe-btn');
        await act(async () => { fireEvent.click(selectBtn); });

        await act(async () => {
            fireEvent.keyDown(window, { key: 'Backspace' });
        });

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/scenes/scene1/config'),
                expect.objectContaining({
                    method: 'PUT',
                    body: expect.stringMatching(/"behaviors":\[\]/)
                })
            );
        });
    });

    it('does not delete keyframe when input is focused', async () => {
        const mockScene = {
            name: 'scene1',
            config: {
                layers: [{ sprite_name: 'dragon', behaviors: [{ type: 'oscillate' }] }]
            },
            used_sprites: ['dragon']
        };
        const refreshMock = vi.fn();

        await act(async () => {
            render(
                <div>
                    <TestWrapper props={{ asset: mockScene, refresh: refreshMock }} />
                    <input data-testid="test-input" />
                </div>
            );
        });

        const selectBtn = screen.getByTestId('select-keyframe-btn');
        await act(async () => { fireEvent.click(selectBtn); });

        const input = screen.getByTestId('test-input');
        input.focus();

        await act(async () => {
            fireEvent.keyDown(window, { key: 'Delete' });
        });

        // Should NOT have called fetch for config update
        const putCalls = global.fetch.mock.calls.filter(call =>
            call[0].includes('/config') && call[1]?.method === 'PUT'
        );
        expect(putCalls.length).toBe(0);
    });
});
