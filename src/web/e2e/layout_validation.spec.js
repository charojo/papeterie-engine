
import { test, expect } from '@playwright/test';
import { ensureSceneExists, openFirstScene, goToSceneList } from './utils.js';

test.describe('Layout Validation', () => {
    test.beforeEach(async ({ page }) => {
        // Clear storage to ensure clean state
        await page.addInitScript(() => window.localStorage.clear());
        await page.goto('/');
        await ensureSceneExists(page);
    });

    test('Scene Selection Dialog - Layout Metrics', async ({ page }) => {
        // 1. Verify Scene List (Grid) Layout
        await goToSceneList(page);

        // Wait for the grid to appear (AssetSelectionGrid)
        const searchInput = page.getByPlaceholder('Search scenes...');
        const createButton = page.getByTestId('create-item-button');

        // Verify Search input visibility and viewport containment
        await expect(searchInput).toBeVisible();
        await expect(searchInput).toBeInViewport();

        // Verify Create Button visibility and viewport containment
        await expect(createButton).toBeVisible();
        await expect(createButton).toBeInViewport();
    });

    test('Add Sprite Dialog - Layout Safety', async ({ page }) => {
        await openFirstScene(page);

        // 1. Open "Add Sprite" Dialog
        // The button is in TimelineControls with text "Add Sprite"
        const addSpriteButton = page.getByRole('button', { name: 'Add Sprite' });
        await expect(addSpriteButton).toBeVisible();
        // Wait for a bit to ensure UI settles
        await page.waitForTimeout(500);
        await addSpriteButton.click();

        // 2. Locate Dialog Elements
        // The dialog typically uses AssetSelectionGrid or similar structure
        // We look for the Search input and Cancel button (if present)
        const dialogSearch = page.getByPlaceholder('Search sprites...');
        // The Cancel button in AssetSelectionGrid (labeled "Close" in SpriteSelectionDialog)
        const cancelButton = page.getByRole('button', { name: 'Close' });

        // 3. Verify Visibility and Viewport Containment
        await expect(dialogSearch).toBeVisible();
        await expect(dialogSearch).toBeInViewport();

        await expect(cancelButton).toBeVisible();
        await expect(cancelButton).toBeInViewport();

        // 4. Check Inter-element Spacing (Regression check for "too close")
        // We get bounding boxes to calculate distance
        const searchBox = await dialogSearch.boundingBox();
        const cancelBox = await cancelButton.boundingBox();

        expect(searchBox).not.toBeNull();
        expect(cancelBox).not.toBeNull();

        // Check horizontal distance
        // Assuming they are on the same row or close. 
        // If cancel is to the right of search:
        // Gap = Cancel.Left - Search.Right
        const horizontalGap = cancelBox.x - (searchBox.x + searchBox.width);

        console.log(`Gap between Search and Cancel: ${horizontalGap}px`);

        // We expect a minimum safe gap, e.g., 8px.
        // If elements are overlapping, this will be negative.
        // If they are touching, 0.
        // If "too close", maybe 4px or less.
        expect(horizontalGap).toBeGreaterThan(8);

        // 5. Check if any button is cut off
        // We ensure the Cancel button's right edge is within the viewport width
        const viewportSize = page.viewportSize();
        // Playwright default viewport is 1280x720
        if (viewportSize) {
            const rightEdge = cancelBox.x + cancelBox.width;
            // Allow a small margin or just strict less than width
            expect(rightEdge).toBeLessThan(viewportSize.width);
        }
    });
});
