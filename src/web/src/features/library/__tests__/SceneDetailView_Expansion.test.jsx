
import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SceneDetailView } from '../components/SceneDetailView';
import * as useResizableHooks from '../../../hooks/useResizable';

// Mock dependencies
vi.mock('../components/AssetDetailLayout', () => ({
    AssetDetailLayout: ({ visualContent, isExpanded }) => (
        <div data-testid="detail-layout" data-is-expanded={isExpanded ? 'true' : 'false'}>
            <div data-testid="detail-visual">{visualContent}</div>
        </div>
    )
}));

vi.mock('../../../ui/typography/Icon', () => ({
    Icon: ({ name }) => <span>{name}</span>
}));

vi.mock('../components/ImageViewer', () => ({
    ImageViewer: () => <div data-testid="image-viewer">ImageViewer</div>
}));

vi.mock('../components/TimelineEditor', () => ({
    TimelineEditor: () => <div data-testid="timeline-editor">TimelineEditor</div>
}));

vi.mock('../components/SpriteListEditor', () => ({
    SpriteListEditor: () => <div>SpriteListEditor</div>
}));

vi.mock('../../../hooks/useAssetController', () => ({
    useAssetController: () => ({
        logs: '',
        layerVisibility: {},
        selectedSprites: [],
        visualPrompt: '',
        setVisualPrompt: vi.fn(),
        asset: { config: { layers: [] } }
    })
}));

describe('SceneDetailView Expansion (Zen Mode)', () => {

    // Mock Hooks
    const mockMainResizable = {
        ratio: 0.67,
        setRatio: vi.fn(),
        isResizing: false,
        startResize: vi.fn()
    };
    const mockTheatreResizable = {
        ratio: 0.65,
        setRatio: vi.fn(),
        isResizing: false,
        startResize: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        // Reset state
        mockMainResizable.ratio = 0.67;
        mockTheatreResizable.ratio = 0.65;

        vi.spyOn(useResizableHooks, 'useResizableRatio').mockImplementation((key) => {
            if (key.includes('theatre-timeline-split')) return mockTheatreResizable;
            if (key === 'papeterie-panel-split') return mockMainResizable;
            return { ratio: 0.5, setRatio: vi.fn() };
        });

        // Mock HTMLElement offsetHeight for theatre container
        Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, value: 1000 });
    });

    it('sets maximize ratios when isExpanded is true', async () => {
        const mockAsset = {
            name: 'test-scene',
            config: {
                layers: [
                    { sprite_name: 'layer1' },
                    { sprite_name: 'layer2' }
                ]
            }
        }; // 2 layers

        // Render with isExpanded=true
        render(
            <SceneDetailView
                asset={mockAsset}
                refresh={vi.fn()}
                onDelete={vi.fn()}
                isExpanded={true}
                toggleExpand={vi.fn()}
            />
        );

        // Run effects
        await act(async () => {
            await new Promise(r => setTimeout(r, 10));
        });

        // 1. Verify AssetDetailLayout receives isExpanded={false} (so it doesn't hide text box)
        const layout = screen.getByTestId('detail-layout');
        expect(layout.getAttribute('data-is-expanded')).toBe('false');

        // 2. Verify Ratio Updates
        // Main Ratio should minimize right panel (max ratio = 0.85)
        expect(mockMainResizable.setRatio).toHaveBeenCalledWith(0.85);

        // Theatre Ratio should minimize timeline logic
        // Mock logic in effect: Target tracks = 2, header = 56, etc.
        // targetPixels = 56 + (2*34) + 10 = 134.
        // targetRatio = 1 - (134/1000) = 0.866
        expect(mockTheatreResizable.setRatio).toHaveBeenCalled();
        const lastCall = mockTheatreResizable.setRatio.mock.calls[0][0];
        expect(lastCall).toBeCloseTo(0.866, 2);
    });

    it('restores ratios when isExpanded becomes false', async () => {
        const mockAsset = { name: 'test-scene', config: { layers: [] } };

        const { rerender } = render(
            <SceneDetailView
                asset={mockAsset}
                refresh={vi.fn()}
                onDelete={vi.fn()}
                isExpanded={true}
                toggleExpand={vi.fn()}
            />
        );

        await act(async () => { await new Promise(r => setTimeout(r, 10)); });

        // Clear mocks to track restoration
        mockMainResizable.setRatio.mockClear();
        mockTheatreResizable.setRatio.mockClear();
        // Since we are mocking the hook return, we need to manually update the 'ratio' prop
        // to simulate that the component state updated.
        // However, restoring logic relies on refs inside the component.
        // We can't easily peek into functional component refs.
        // But if the restore logic works, it should call setRatio with defaults (0.67 and 0.65) if no history,
        // OR with the history from the previous render.

        // Rerender with isExpanded=false
        rerender(
            <SceneDetailView
                asset={mockAsset}
                refresh={vi.fn()}
                onDelete={vi.fn()}
                isExpanded={false}
                toggleExpand={vi.fn()}
            />
        );

        await act(async () => { await new Promise(r => setTimeout(r, 10)); });

        // Verify restoration
        expect(mockMainResizable.setRatio).toHaveBeenCalledWith(0.67);
        expect(mockTheatreResizable.setRatio).toHaveBeenCalledWith(0.65);
    });
});
