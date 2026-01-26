import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SceneSelectionDialog } from '../components/SceneSelectionDialog';

// Mock dependencies
vi.mock('../../../ui/typography/Icon', () => ({
    Icon: ({ name, className }) => <span data-testid={`icon-${name}`} className={className}>{name}</span>
}));

// We use real AssetSelectionGrid to test integration
vi.mock('../../../ui/forms/Input', () => ({
    Input: (props) => <input data-testid="mock-input" {...props} />
}));

vi.mock('../../../ui/layout/Button', () => ({
    Button: ({ children, onClick, ...props }) => <button onClick={onClick} {...props}>{children}</button>
}));

describe('SceneSelectionDialog', () => {
    const mockScenes = [
        {
            name: 'Scene 1',
            config: {
                layers: [{ sprite_name: 'test' }],
                background_image: '/bg.png'
            }
        },
        {
            name: 'Scene 2',
            config: {
                layers: [{ sprite_name: 'a' }, { sprite_name: 'b' }]
            },
            used_sprites: ['sprite1']
        }
    ];

    it('renders the zoom slider via AssetSelectionGrid', () => {
        render(<SceneSelectionDialog scenes={mockScenes} />);

        const slider = screen.getByTitle('Zoom');
        expect(slider).toBeInTheDocument();
    });

    it('updates grid style when zoom changes', () => {
        render(<SceneSelectionDialog scenes={mockScenes} />);

        const slider = screen.getByTitle('Zoom');

        // Find by the item's parent to get the grid container
        const item = screen.getByTestId('item-Scene 1');
        const gridContainer = item.parentElement;

        expect(gridContainer).toHaveStyle({
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))'
        });

        fireEvent.change(slider, { target: { value: '400' } });

        expect(gridContainer).toHaveStyle({
            gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))'
        });
    });



    it('renders thumbnails with layer count and name', () => {
        render(<SceneSelectionDialog scenes={mockScenes} />);

        const item1 = screen.getByTestId('item-Scene 1');

        // Layer count overlay
        expect(within(item1).getByTestId('icon-layers')).toBeInTheDocument();
        expect(within(item1).getByText('1')).toBeInTheDocument();

        // Overlay Title (Scene Name)
        expect(within(item1).getByText('Scene 1')).toBeInTheDocument();
    });
});
