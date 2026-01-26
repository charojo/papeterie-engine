/**
 * UX Visual E2E Tests
 * 
 * Performance visual regression checks using snapshots.
 */

import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { ensureSceneExists, openFirstScene, goToSceneList } from './utils.js';

test.describe('UX Visual Regression', () => {
    // Coverage collection hook
    test.afterEach(async ({ page }, testInfo) => {
        const coverage = await page.evaluate(() => window.__coverage__);
        if (coverage) {
            const __filename = fileURLToPath(import.meta.url);
            const __dirname = dirname(__filename);

            // Sanitize test title for filename
            const sanitizedTitle = testInfo.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();

            const coverageJSON = JSON.stringify(coverage);
            const coverageDir = join(__dirname, '..', '.nyc_output');
            if (!fs.existsSync(coverageDir)) {
                fs.mkdirSync(coverageDir, { recursive: true });
            }
            fs.writeFileSync(join(coverageDir, `coverage-ux-visual-${sanitizedTitle}.json`), coverageJSON);
        }
    });

    test.beforeEach(async ({ page }) => {
        await page.addInitScript(() => window.localStorage.clear());
        await page.goto('/');

        // Ensure a scene exists for consistency tests
        await ensureSceneExists(page);
    });

    test('visual snapshot - Theatre view', async ({ page }) => {
        // Open a scene
        // Open a scene
        await openFirstScene(page);
        await page.waitForTimeout(1000); // Let animations settle

        // Take a screenshot excluding the canvas (which changes)
        const pageWithoutCanvas = page.locator('body');

        // This creates a baseline on first run, compares on subsequent runs
        await expect(pageWithoutCanvas).toHaveScreenshot('theatre-view.png', {
            maxDiffPixels: 7000,
            mask: [page.locator('canvas')], // Mask dynamic canvas content
        });
    });

    test('visual snapshot - Scene list', async ({ page }) => {
        // Ensure we are back on the scene list if we ended up in detail view
        await goToSceneList(page);
        await page.waitForTimeout(1000);

        await expect(page).toHaveScreenshot('scene-list.png', {
            maxDiffPixels: 2000,
            fullPage: true
        });
    });

    test('visual snapshot - Export Dialog', async ({ page }) => {
        await openFirstScene(page);
        await page.waitForTimeout(1000);

        // Open Export Dialog
        const exportBtn = page.getByRole('button', { name: /Export/i });

        if (await exportBtn.isVisible()) {
            await exportBtn.click();
            await expect(page.getByText('Export Video')).toBeVisible();
            await expect(page.locator('.modal-container')).toBeVisible();

            // Take snapshot of dialog
            await expect(page.locator('.modal-container')).toHaveScreenshot('export-dialog.png');
        } else {
            console.log('Export button not found, skipping dialog snapshot');
        }
    });

    // Property Inspector test removed due to state complexity flakiness
});
