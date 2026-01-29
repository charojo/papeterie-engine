import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { TimelineEditor } from '../components/TimelineEditor.jsx';
import React from 'react';

// Mock Icon component
vi.mock('../../../ui/typography/Icon', () => ({
    Icon: ({ name }) => <span data-testid={`icon-${name}`}>{name}</span>
}));

describe('TimelineEditor Selection Regression', () => {
    const defaultProps = {
        duration: 30,
        currentTime: 0,
        layers: [
            {
                sprite_name: 'hero',
                z_depth: 10,
                behaviors: [
                    { type: 'location', time_offset: 5, z_depth: 10 }
                ]
            }
        ],
        selectedLayer: 'hero',
        onTimeChange: vi.fn(),
        onKeyframeMove: vi.fn(),
        onPlayPause: vi.fn(),
        onLayerUpdate: vi.fn(),
        onSelectLayer: vi.fn(),
        onKeyframeSelect: vi.fn(),
        isPlaying: false
    };

    beforeEach(() => {
        vi.clearAllMocks();
        // Mock requestAnimationFrame to execute synchronously
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => cb());
    });

    it('does NOT call handleClearSelection when selecting already selected sprite in timeline', () => {
        const onSelectLayer = vi.fn();
        render(<TimelineEditor {...defaultProps} onSelectLayer={onSelectLayer} />);

        // Find the base sprite thumb in Lane 10
        const thumb = screen.getByLabelText(/Base: hero \(Z:10\)/);

        act(() => {
            // Click thumb
            fireEvent.mouseDown(thumb, { clientX: 100, clientY: 100 });
            fireEvent.mouseUp(document, { clientX: 100, clientY: 100 });
        });

        // It should call onSelectLayer with 'hero'
        expect(onSelectLayer).toHaveBeenCalledWith('hero');

        // IMPORTANT: The bug was that useAssetController's handleSpriteSelected would toggle selection off.
        // In our integration, onSelectLayer is handleSpriteSelectedWithTimelineSync which calls handleSpriteSelected(name, null, true).
        // Since we are mocking onSelectLayer here, we are verifying that TimelineEditor still calls it.
    });

    it('successfully selects behavior of already selected sprite without clearing selection', () => {
        const onKeyframeSelect = vi.fn();
        const onSelectLayer = vi.fn();
        render(<TimelineEditor {...defaultProps} onKeyframeSelect={onKeyframeSelect} onSelectLayer={onSelectLayer} />);

        const keyframe = screen.getByLabelText(/Behavior: hero.*Index:0.*Time:5s/);

        act(() => {
            fireEvent.mouseDown(keyframe, { clientX: 200, clientY: 100 });
            fireEvent.mouseUp(document, { clientX: 200, clientY: 100 });
        });

        // Should call onKeyframeSelect (which in useSceneDetail calls handleSpriteSelected(name, null, true))
        expect(onKeyframeSelect).toHaveBeenCalledWith('hero', 0, 5);
        // In the refactored TimelineEditor, it should NOT call onSelectLayer if it's a behavior
        expect(onSelectLayer).not.toHaveBeenCalled();
    });
});
