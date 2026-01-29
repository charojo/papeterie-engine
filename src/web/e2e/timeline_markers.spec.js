import { test, expect } from '@playwright/test';
import { ensureSceneExists, openFirstScene } from './utils.js';

test.describe('Timeline Editor Visual Tests', () => {
    test.beforeEach(async ({ page }) => {
        // Navigate and ensure a scene exists
        await page.goto('/');

        await ensureSceneExists(page);
    });

    test('time offset triangle markers are visible in timeline ruler', async ({ page }) => {
        // Ensure we open a scene
        await openFirstScene(page);

        // Ensure we are in the scene detail view
        await expect(page.locator('.scene-detail-visual-wrapper')).toBeVisible({ timeout: 10000 });



        // Wait for timeline to be visible
        const timelineRuler = page.locator('[data-testid="timeline-ruler"]');
        await expect(timelineRuler).toBeVisible({ timeout: 10000 });

        // Check for time offset markers (should exist if there are behaviors with time_offset > 0)
        let offsetMarkers = page.locator('[data-testid="time-offset-marker"]');
        let markerCount = await offsetMarkers.count();

        // Log marker count for debugging
        console.log(`Found ${markerCount} time offset markers`);

        if (markerCount === 0) {
            console.log('No markers found, adding a behavior at 5s...');
            // 1. Move playhead to 5s
            const scrubber = page.locator('.timeline-scrubber');
            await scrubber.fill('5');
            await page.waitForTimeout(500);

            console.log('2. Clicking "Add Behavior" for the first visible sprite in the list');

            // Check if there are any sprites
            if (await page.locator('.card-interactive').count() === 0) {
                console.log('No sprites found. Adding a test sprite...');

                // 1. Click Add Sprite Button in Timeline Toolbar
                const addSpriteBtn = page.locator('button[title="Add Sprite"]');
                await addSpriteBtn.waitFor({ state: 'visible', timeout: 5000 });
                await addSpriteBtn.click();

                // 2. Wait for Sprite Selection Dialog/Grid
                const grid = page.locator('.asset-selection-grid');
                await grid.waitFor({ state: 'visible', timeout: 5000 });

                // 3. Switch to Global filter to ensure we see default sprites
                const globalBtn = page.getByRole('button', { name: 'Global' });
                if (await globalBtn.isVisible()) {
                    await globalBtn.click();
                    // Wait for loading to finish/items to appear
                    await page.waitForTimeout(1000);
                }

                // 4. Click the first available sprite item
                const firstSprite = page.locator('.asset-item-card:not([data-testid="create-item-button"])').first();
                await firstSprite.waitFor({ state: 'visible', timeout: 10000 });
                console.log('Selecting sprite:', await firstSprite.getAttribute('data-testid'));
                await firstSprite.click();

                // 5. Wait for dialog to close and sprite list to show items
                await grid.waitFor({ state: 'hidden', timeout: 5000 });
                console.log('Sprite added, dialog closed.');
            }

            // Wait for at least one sprite to be loaded in the list
            await page.locator('.card-interactive').first().waitFor({ state: 'visible', timeout: 10000 });

            // Try to find the button inside a sprite accordion item specifically
            // The structure is roughly: .card-interactive > div (header) > .sl-col-add > button
            const addBehaviorBtn = page.locator('.card-interactive .sl-col-add button[title="Add Behavior"]').first();
            await addBehaviorBtn.waitFor({ state: 'visible', timeout: 5000 });
            await addBehaviorBtn.click();

            // 3. Select a behavior type from the menu
            // We expect the menu to be open now.
            // Use a highly specific selector for the menu item to avoid ambiguity
            const behaviorOption = page.locator('.sl-behavior-menu-item').filter({ hasText: 'Location' });
            await behaviorOption.waitFor({ state: 'visible', timeout: 5000 });
            await behaviorOption.click({ force: true });

            console.log('4. Waiting for behavior to be added to the list');
            // Wait for the behavior to appear in the list (it should be expanded)
            await page.locator('.sl-expanded-content').first().waitFor({ state: 'visible', timeout: 5000 });

            console.log('5. Waiting for marker to appear');
            // 5. Wait for marker to appear
            // Force a small wait to ensure canvas/timeline re-renders
            await page.waitForTimeout(1000);
            await expect(page.locator('[data-testid="time-offset-marker"]').first()).toBeVisible({ timeout: 5000 });

            // Re-count markers
            offsetMarkers = page.locator('[data-testid="time-offset-marker"]');
            markerCount = await offsetMarkers.count();
            console.log(`Found ${markerCount} markers after adding behavior`);
        }

        if (markerCount > 0) {
            // Verify the first marker is visible
            const firstMarker = offsetMarkers.first();
            await expect(firstMarker).toBeVisible();

            // Verify the marker has an aria-label attribute for accessibility
            const ariaLabel = await firstMarker.getAttribute('aria-label');
            expect(ariaLabel).toMatch(/Keyframe at \d+\.\d+s/);

            // Verify the triangle element exists inside
            const triangle = firstMarker.locator('div');
            await expect(triangle).toBeVisible();

            // Visual check: take a screenshot of the ruler area
            await expect(timelineRuler).toHaveScreenshot('timeline-ruler-markers.png', {
                maxDiffPixels: 500
            });
        } else {
            throw new Error('Failed to create or find time offset markers');
        }
    });
});
