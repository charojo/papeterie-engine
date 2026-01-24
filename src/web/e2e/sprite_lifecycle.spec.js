import { test, expect } from '@playwright/test';
import { ensureSceneExists } from './utils.js';
import path from 'path';
import fs from 'fs';

test.describe('Sprite Lifecycle E2E', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        const loginButton = page.getByRole('button', { name: 'Enter Local Theater' });
        if (await loginButton.isVisible({ timeout: 5000 }).catch(() => false)) {
            await loginButton.click();
        }
        await ensureSceneExists(page);

        // If we are on the selection page, open the first scene
        const sceneItem = page.locator('[data-testid^="item-"]').first();
        if (await sceneItem.isVisible()) {
            console.log('Opening the first available scene...');
            await sceneItem.click();
        }

        // Wait for Scene Detail View to load
        await expect(page.locator('canvas, [data-testid="scene-detail-view"]')).toBeVisible({ timeout: 15000 });
    });

    test('should manage full sprite lifecycle', async ({ page }) => {
        const spriteName = `e2e_sprite_${Math.floor(Math.random() * 1000)}`;
        const dummyPngPath = path.join(process.cwd(), 'e2e-dummy-sprite.png');
        const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        fs.writeFileSync(dummyPngPath, Buffer.from(dummyPngBase64, 'base64'));

        try {
            // 1. Open Add Sprite Dialog
            console.log('Opening Add Sprite dialog...');
            await page.locator('button[title="Add Sprite"]').click();
            await expect(page.getByText('Add Sprite to Scene')).toBeVisible();

            // 2. Upload New Sprite
            console.log(`Uploading new sprite: ${spriteName}...`);
            await page.locator('[data-testid="create-item-button"]').click();
            await page.fill('#sprite-name', spriteName);
            await page.locator('input[type="file"]').setInputFiles(dummyPngPath);
            await page.click('button:has-text("Create Sprite")');

            // 3. Confirm Added to Scene
            console.log('Confirming sprite added to scene...');
            await expect(page.locator(`[id="sprite-list-item-${spriteName}"]`)).toBeVisible({ timeout: 10000 });

            // 4. Remove from Scene via Sprite List (Sidebar)
            console.log('Removing sprite via sidebar...');
            const sidebarItem = page.locator(`[id="sprite-list-item-${spriteName}"]`);
            await sidebarItem.hover();
            // The remove button in sidebar is a Button with icon="close" and title="Remove from Scene"
            const sidebarRemoveBtn = sidebarItem.locator('button[title="Remove from Scene"]');
            await sidebarRemoveBtn.click();
            await expect(sidebarItem).not.toBeVisible();

            // 5. Add back via Add Sprite Dialog (Global Tab)
            console.log('Adding sprite back via Library...');
            await page.locator('button[title="Add Sprite"]').click();
            await page.click('button:has-text("Global")'); // Switch to global library

            const spriteCard = page.locator(`[data-testid="item-${spriteName}"]`);
            await expect(spriteCard).toBeVisible();
            await spriteCard.click(); // Click to add
            await expect(page.locator(`[id="sprite-list-item-${spriteName}"]`)).toBeVisible();

            // 6. Remove from Scene via Add Sprite Dialog (Library View)
            console.log('Removing sprite via Library view (X button)...');
            await page.locator('button[title="Add Sprite"]').click();
            await page.click('button:has-text("Global")');

            const spriteCardLibrary = page.locator(`[data-testid="item-${spriteName}"]`);
            await spriteCardLibrary.hover();
            const libraryRemoveBtn = spriteCardLibrary.locator('[data-testid="action-remove"]');
            await libraryRemoveBtn.click();

            // Confirm "In Scene" indicator is gone or just check sidebar
            // The close button has text "Cancel" in the grid header
            await page.getByRole('button', { name: 'Close', exact: true }).click();
            await expect(page.locator(`[id="sprite-list-item-${spriteName}"]`)).not.toBeVisible();

            // 7. Delete Permanently via Add Sprite Dialog
            console.log('Deleting sprite permanently...');
            await page.locator('button[title="Add Sprite"]').click();
            await page.click('button:has-text("Global")');

            const spriteCardDelete = page.locator(`[data-testid="item-${spriteName}"]`);
            await spriteCardDelete.hover();
            const deleteBtn = spriteCardDelete.locator('[data-testid="action-delete"]');
            await deleteBtn.click();

            // Handle DeleteConfirmationDialog
            await expect(page.getByText('Delete Sprite?')).toBeVisible();
            await page.click('text=Delete Completely');
            await page.click('button:has-text("Confirm")');

            // 8. Confirm Deleted from Library
            console.log('Confirming sprite deleted from library...');
            await expect(page.locator(`[data-testid="item-${spriteName}"]`)).not.toBeVisible();

        } finally {
            if (fs.existsSync(dummyPngPath)) fs.unlinkSync(dummyPngPath);
        }
    });
});
