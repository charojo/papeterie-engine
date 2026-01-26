import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SpriteSelectionDialog } from '../components/SpriteSelectionDialog';
import { API_BASE } from '../../../config';

// Mock matchMedia for components that might use it
window.matchMedia = window.matchMedia || function () {
    return {
        matches: false,
        addListener: function () { },
        removeListener: function () { }
    };
};

// Mock sonner toast
vi.mock('sonner', () => ({
    toast: {
        error: vi.fn(),
        success: vi.fn(),
        promise: vi.fn((p) => p),
    }
}));

describe('SpriteDeleteFlow', () => {
    const mockSprites = [
        { name: 'oogie', image_url: '/users/default/sprites/oogie/oogie.png' },
        { name: 'stars', image_url: '/users/default/sprites/stars/stars.png' }
    ];

    const mockOnAdd = vi.fn();
    const mockOnRemoveFromScene = vi.fn();
    const mockOnClose = vi.fn();
    const mockOnRefresh = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        global.fetch = vi.fn();
        global.window.confirm = vi.fn(() => true);

        // Default mock for global sprites
        global.fetch.mockImplementation((url) => {
            if (url.includes('/sprites/global')) {
                return Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve(mockSprites)
                });
            }
            return Promise.reject(new Error('Unknown URL'));
        });
    });

    it('completes the full sprite lifecycle: upload, add, remove, delete', async () => {
        render(
            <SpriteSelectionDialog
                sprites={mockSprites}
                sceneSprites={['stars']}
                sceneName="TestScene"
                onAdd={mockOnAdd}
                onRemoveFromScene={mockOnRemoveFromScene}
                onClose={mockOnClose}
                onRefresh={mockOnRefresh}
            />
        );

        // 1. Verify initial state (Global filter is default if no sceneName match in localStorage)
        // Wait for the library to load
        await waitFor(() => {
            expect(screen.getByText('oogie')).toBeInTheDocument();
        });

        // 2. Click "Upload New"
        const uploadBtn = screen.getByTestId('create-item-button');
        fireEvent.click(uploadBtn);
        expect(screen.getByText('Upload New Sprite')).toBeInTheDocument();

        // 3. Mock upload response
        global.fetch.mockImplementationOnce((url) => {
            if (url.includes('/sprites/upload')) {
                return Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve({ name: 'new_sprite' })
                });
            }
            return Promise.reject(new Error('Unknown URL'));
        });

        // Fill form and submit
        const nameInput = screen.getByPlaceholderText(/e.g. mythical_dragon/i);
        const fileInput = screen.getByLabelText(/Source Image/i);

        fireEvent.change(nameInput, { target: { value: 'new_sprite' } });
        const file = new File(['<svg></svg>'], 'new_sprite.svg', { type: 'image/svg+xml' });
        fireEvent.change(fileInput, { target: { files: [file] } });

        fireEvent.click(screen.getByRole('button', { name: /Create Sprite/i }));

        // Verify upload success and back to grid
        await waitFor(() => {
            expect(mockOnAdd).toHaveBeenCalledWith({ name: 'new_sprite' });
        });

        // 4. Test Removal (stars is in scene)
        screen.getByTestId('item-stars');
        // Hover simulated by presence in DOM, we check for actions
        expect(screen.getByTitle(/Remove "stars" from TestScene/i)).toBeInTheDocument();

        const removeBtn = screen.getByTitle(/Remove "stars" from TestScene/i);
        fireEvent.click(removeBtn);
        expect(mockOnRemoveFromScene).toHaveBeenCalledWith('stars');

        // 5. Test Permanent Deletion (oogie is global)
        screen.getByTestId('item-oogie');

        // Check if delete button exists
        const oogieItem = screen.getByTestId('item-oogie');
        const deleteBtn = within(oogieItem).getByTitle('Delete permanently');
        expect(deleteBtn).toBeInTheDocument();

        // Click delete
        fireEvent.click(deleteBtn);

        // Verify DeleteConfirmationDialog appears
        expect(screen.getByText(/Delete Sprite\?/i)).toBeInTheDocument();

        // Select 'Delete Completely' mode (it's a radio label/button)
        const deleteOption = screen.getByText(/Delete Completely/i);
        fireEvent.click(deleteOption);

        // Mock delete response
        global.fetch.mockImplementationOnce((url) => {
            if (url.includes('/sprites/oogie') && url.includes('mode=delete')) {
                return Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve({ name: 'oogie', message: 'Deleted' })
                });
            }
            return Promise.reject(new Error('Unknown URL'));
        });

        // Click confirm in the dialog
        const confirmBtn = screen.getByRole('button', { name: /Confirm/i });
        fireEvent.click(confirmBtn);

        // Verify fetch (API call now includes mode=delete from dialog)
        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/sprites/oogie?mode=delete'),
                expect.objectContaining({ method: 'DELETE' })
            );
        });

        // Verify UI update (oogie should be gone)
        await waitFor(() => {
            expect(screen.queryByText('oogie')).not.toBeInTheDocument();
        });
    });
});
