
import { test, expect } from '@playwright/test';
import { ensureSceneExists } from './utils.js';

test.describe('Smoke Test - Crash Detection', () => {
    let consoleErrors = [];

    const checkForCrash = async (page, stepName) => {
        console.log(`[SmokeTest] CHECKING FOR CRASH: ${stepName}`);
        const bodyText = await page.innerText('body');
        if (bodyText.includes('Something went wrong')) {
            throw new Error(`CRASH DETECTED at ${stepName}: "Something went wrong" found in body.`);
        }
        if (consoleErrors.length > 0) {
            const fatalErrors = consoleErrors.filter(err => !err.includes('HTMLMediaElement'));
            if (fatalErrors.length > 0) {
                throw new Error(`CRASH DETECTED at ${stepName}: Fatal console errors found:\n${fatalErrors.join('\n')}`);
            }
        }
        console.log(`[SmokeTest] No crash detected at ${stepName}.`);
    };

    test.beforeEach(({ page }) => {
        consoleErrors = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.log(`[SmokeTest] CONSOLE ERROR: ${msg.text()}`);
                consoleErrors.push(msg.text());
            }
        });

        page.on('pageerror', exception => {
            console.log(`[SmokeTest] PAGE ERROR (Uncaught Exception): ${exception.message}`);
            consoleErrors.push(`Uncaught exception: ${exception.message}`);
        });
    });

    test('should NOT crash during basic navigation and playback @smoke', async ({ page }) => {
        // 1. Navigate to dashboard
        console.log('[SmokeTest] STEP 1: Navigating to dashboard...');
        await page.goto('/');
        await checkForCrash(page, 'Step 1: Dashboard Navigation');

        // 2. Handle Login if needed
        console.log('[SmokeTest] STEP 2: Handling Login...');
        const loginButton = page.getByRole('button', { name: 'Enter Local Theater' });
        if (await loginButton.isVisible({ timeout: 5000 }).catch(() => false)) {
            await loginButton.click();
            await checkForCrash(page, 'Step 2: Post-Login');
        } else {
            console.log('[SmokeTest] Login button not visible, assuming session persisted.');
        }

        // 3. Ensure a scene exists
        console.log('[SmokeTest] STEP 3: Ensuring scene exists...');
        await ensureSceneExists(page);
        await checkForCrash(page, 'Step 3: After ensureSceneExists');

        // 4. Open a scene
        // 4. Open a scene (if not already open)
        console.log('[SmokeTest] STEP 4: Opening a scene...');
        const detailViewVisible = await page.locator('canvas, [data-testid="scene-detail-view"]').first().isVisible().catch(() => false);

        if (!detailViewVisible) {
            const sceneItem = page.locator('[data-testid^="item-"]').first();
            await expect(sceneItem, 'A scene item should be visible').toBeVisible();
            await sceneItem.click();
            await checkForCrash(page, 'Step 4: After clicking scene item');
        } else {
            console.log('[SmokeTest] Already in detail view, skipping selection.');
        }

        // 5. Verify detail view loaded
        console.log('[SmokeTest] STEP 5: Verifying detail view...');
        await page.waitForSelector('canvas, [data-testid="scene-detail-view"]', { timeout: 15000 });
        await checkForCrash(page, 'Step 5: Detail View Loaded');

        // 6. Verify Playback
        console.log('[SmokeTest] STEP 6: Verifying playback...');
        const playButton = page.getByRole('button', { name: 'Play Scene' });
        if (await playButton.isVisible()) {
            await playButton.click();
            // Wait for canvas to be stable
            await page.waitForTimeout(2000);
            await checkForCrash(page, 'Step 6: During/After Playback');
        } else {
            console.log('[SmokeTest] Play button not visible in detail view.');
        }

        console.log('[SmokeTest] Final check for errors...');
        await checkForCrash(page, 'Final Step');

        console.log('[SmokeTest] Smoke test passed successfully.');
    });

    test.afterEach(async ({ page }) => {
        // Double check for crash markers even if test passed
        await checkForCrash(page, 'Test Cleanup');
    });
});
