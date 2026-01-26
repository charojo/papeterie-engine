import { test, expect } from '@playwright/test';
import { ensureSceneWithSpecificNameExists } from './utils.js';

test.describe('UI Dialogs & Components', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');

        // Wait for spinner to be gone
        await page.waitForSelector('.animate-spin', { state: 'detached', timeout: 10000 }).catch(() => { });

        const loginButton = page.getByRole('button', { name: 'Enter Local Theater' });
        if (await loginButton.isVisible({ timeout: 5000 }).catch(() => false)) {
            await loginButton.click();
        }

        // If "Open Scene" welcome button is visible, we might need to click it to reach the app shell/scene list
        const openSceneBtn = page.locator('[data-testid="welcome-open-scene"]');
        if (await openSceneBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await openSceneBtn.click();
        }

        await expect(page.locator('.app-container')).toBeVisible({ timeout: 15000 });
    });

    test('should load all Settings Menu sub-views', async ({ page }) => {
        // 1. Open Settings Menu
        const settingsTrigger = page.getByRole('button', { name: 'Settings' });
        await settingsTrigger.waitFor({ state: 'visible', timeout: 10000 });
        await settingsTrigger.click();

        // 2. Verify Menu Open
        await expect(page.getByRole('menuitem', { name: 'Design System' })).toBeVisible({ timeout: 5000 });

        // 3. Test "Design System"
        await page.getByRole('menuitem', { name: 'Design System' }).click();
        await expect(page.getByRole('heading', { name: 'Papeterie Design System' })).toBeVisible({ timeout: 10000 });
        await expect(page.getByText('Buttons')).toBeVisible();

        // Go back
        await page.getByRole('button', { name: 'Close' }).click();
        await expect(page.getByRole('menuitem', { name: 'Design System' })).not.toBeVisible(); // Menu closed or we are back to main view

        // Re-open menu
        await settingsTrigger.click();

        // 4. Test "Keyboard Shortcuts"
        await page.getByRole('menuitem', { name: 'Keyboard Shortcuts' }).click();
        await expect(page.getByRole('heading', { name: 'Keyboard Shortcuts' })).toBeVisible({ timeout: 10000 });

        // Go back
        await page.getByRole('button', { name: 'Close' }).click();

        // Re-open menu
        await settingsTrigger.click();

        // 5. Test "Open Source Licenses"
        await page.getByRole('menuitem', { name: 'Licenses' }).click();
        await expect(page.getByRole('heading', { name: 'Open Source Licenses' })).toBeVisible({ timeout: 10000 });
        await page.getByText('React').first().waitFor(); // Check for actual content

        // Go back
        await page.getByRole('button', { name: 'Close' }).click();
    });

    test('should open and close Export Dialog in a scene', async ({ page }) => {
        // 1. Enter a scene
        await ensureSceneWithSpecificNameExists(page, 'ui_test_scene');

        // Ensure we are in detail view (canvas visible)
        await expect(page.locator('canvas')).toBeVisible();

        // 2. Find Export Video button (Share icon)
        // In StageControls.jsx: title="Export Video", icon="share"
        const exportBtn = page.locator('button[title="Export Video"]');

        // Wait for it to be attached and visible
        await expect(exportBtn).toBeVisible({ timeout: 10000 });
        await exportBtn.click();

        // 3. Verify Dialog
        await expect(page.getByRole('heading', { name: 'Export Video' })).toBeVisible({ timeout: 10000 });
        await expect(page.getByText('Duration')).toBeVisible();

        // 4. Close Dialog
        // Look for Cancel button (primary way to close when idle)
        await page.getByRole('button', { name: 'Cancel' }).click();

        // If "Close" text isn't there, look for icon button in dialog header
        // Assuming generic dialog structure
        // await page.locator('div[role="dialog"] button[aria-label="Close"]').click();

        await expect(page.getByText('Format')).not.toBeVisible();
    });

    test('should handle Scene Selection interaction', async ({ page }) => {
        // 1. Ensure we are in a scene first
        await ensureSceneWithSpecificNameExists(page, 'ui_test_scene');

        // 2. Click "Create/Open a Scene" (Scene icon in top bar)
        await page.locator('button[title="Create/Open a Scene"]').click();

        // 3. Verify Scene Selection Dialog
        await expect(page.getByRole('heading', { name: 'Open a Scene' })).toBeVisible({ timeout: 10000 });

        // 4. Click Cancel (if available) or clicking outside?
        // SceneSelectionDialog.jsx: onCancel prop is passed.
        // It usually has a "Cancel" button if invoked from a scene.

        const cancelBtn = page.getByRole('button', { name: 'Cancel' });
        const closeBtn = page.getByRole('button', { name: 'Close' });
        if (await cancelBtn.isVisible()) {
            await cancelBtn.click();
        } else if (await closeBtn.isVisible()) {
            await closeBtn.click();
        } else {
            // If no cancel button, maybe click the "Back" arrow if it became a full view?
            // Or re-select the current scene to go back.
            // Let's try clicking the "Close" or "Cancel" equivalent.

            // If checking `SceneSelectionDialog.jsx`, it renders a dialog.
            // Let's assume there is a Close/Cancel mechanism.
            // If not found, skip this step or fail.
            console.log('Cancel button not found, checking for close icon...');
            const closeIcon = page.locator('.scene-selection-dialog button').filter({ has: page.locator('svg[data-icon="close"]') });
            if (await closeIcon.isVisible()) {
                await closeIcon.click();
            }
        }

        // 5. Verify back in scene
        await expect(page.locator('canvas')).toBeVisible();
    });
});
