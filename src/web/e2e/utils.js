import fs from 'fs';
import path from 'path';

/**
 * Ensures at least one scene exists. If not, creates a dummy scene.
 * @param {import('@playwright/test').Page} page 
 */
export async function ensureSceneExists(page) {
    // 0. Wait for App Initialization
    // 0. Wait for App Initialization
    console.log('[ensureSceneExists] Waiting for app initialization (spinner)...');

    try {
        await page.waitForSelector('.animate-spin', { state: 'detached', timeout: 15000 });
        console.log('[ensureSceneExists] Spinner detached.');
    } catch (e) {
        console.log('[ensureSceneExists] Spinner did not detach (or was never present):', e.message);
    }

    // 0.5 Handle Login (if present)
    const loginButton = page.getByRole('button', { name: 'Enter Local Theater' });
    if (await loginButton.isVisible({ timeout: 5000 }).catch(() => false)) {
        console.log('[ensureSceneExists] Login button found. Clicking "Enter Local Theater"...');
        await loginButton.click();

        // Wait for login transition
        await page.waitForTimeout(1000);
    } else {
        console.log('[ensureSceneExists] Login button not visible. Assuming already logged in.');
    }

    // Ensure App Shell is loaded
    console.log('[ensureSceneExists] Waiting for .app-container...');
    try {
        await page.waitForSelector('.app-container', { timeout: 15000 });
        console.log('[ensureSceneExists] .app-container found.');
    } catch (e) {
        throw new Error(`Timed out waiting for .app-container. The App Shell failed to load within 15s. Original error: ${e.message}`);
    }

    // 4. Try to find a scene. 
    // If we are already in a scene detail view, we are good.
    const isDetailView = await page.locator('canvas, .scene-detail-visual-wrapper').isVisible({ timeout: 3000 }).catch(() => false);
    if (isDetailView) {
        console.log('[ensureSceneExists] Already in detail view. A scene clearly exists.');
        return;
    }

    // 0. Handle Welcome Screen: If "Open Scene" is visible, click it to go to selection view
    const openSceneBtn = page.locator('[data-testid="welcome-open-scene"]');
    const isWelcome = await openSceneBtn.isVisible({ timeout: 2000 }).catch(() => false);

    if (isWelcome) {
        console.log('On Welcome Screen. Clicking "Open Scene"...');
        await openSceneBtn.click();
    } else {
        console.log('"Open Scene" button not visible. Assuming we are already in Scene Selection or elsewhere.');
    }

    // 1. Check if any scene is already visible in the list
    const sceneItem = page.locator('[data-testid^="item-"]').first();
    const sceneExists = await sceneItem.isVisible({ timeout: 3000 }).catch(() => false);

    if (sceneExists) {
        console.log('[ensureSceneExists] Scene found in list.');
        return;
    }

    console.log('No scenes found, creating a dummy test scene...');

    // 2. Open Create Dialog
    const createBtn = page.locator('[data-testid="create-item-button"]');
    // Ensure we await visibility before clicking to avoid immediate failure if it's animating
    await createBtn.waitFor({ state: 'visible', timeout: 10000 });
    await createBtn.click();

    // 3. Select "Upload Scene"
    const uploadOption = page.locator('[data-testid="create-option-upload-scene"]');
    await uploadOption.click();

    // 4. Fill form
    const sceneName = `test_scene_${Math.floor(Math.random() * 1000)}`;
    console.log(`Using scene name: ${sceneName}`);
    await page.fill('#scene-name', sceneName);

    // 5. Create dummy 1x1 PNG
    const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const filePath = path.join(process.cwd(), 'test-dummy.png');
    fs.writeFileSync(filePath, Buffer.from(dummyPngBase64, 'base64'));

    // 6. Upload file
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(filePath);

    // Ensure test-results dir exists
    if (!fs.existsSync('test-results')) {
        fs.mkdirSync('test-results', { recursive: true });
    }
    await page.screenshot({ path: `test-results/create-form-${sceneName}.png` });

    // 7. Submit
    const submitBtn = page.locator('[data-testid="upload-scene-submit"]');
    await submitBtn.click();
    console.log('Submit button clicked.');

    // 8. Wait for redirection or success
    // We expect to land on scene-detail view which has a canvas or some indicator
    console.log('8. Waiting for redirection to scene detail view (or Sprite Review)...');
    try {
        await page.waitForSelector('canvas, [data-testid="scene-detail-view"], [data-testid="sprite-review-proceed"]', { timeout: 30000 });

        // Handle Sprite Review if it appears
        const proceedBtn = page.locator('[data-testid="sprite-review-proceed"]');
        if (await proceedBtn.isVisible()) {
            console.log('Sprite Review Step detected. Clicking Proceed...');
            await proceedBtn.click();
            // Now wait for the actual detail view
            await page.waitForSelector('canvas, .scene-detail-visual-wrapper', { timeout: 15000 });
        }

        console.log('Scene detail view found.');
    } catch (e) {
        console.log('DEBUG: Failed to find scene detail view. Current URL:', page.url());
        const content = await page.content();
        console.log('DEBUG: Page HTML length:', content.length);
        throw new Error(`Timed out waiting for scene detail view after creation. Expected canvas, [data-testid="scene-detail-view"], or [data-testid="sprite-review-proceed"] to appear. Original error: ${e.message}`);
    }

    /*
    // Ensure we are back at the landing page for consistency in tests
    if (!page.url().endsWith('/') && !page.url().includes('scene-selection')) {
        console.log('Navigating back to root/landing...');
        await page.goto('/');

        // Handle login again if it kicks us out
        const loginButton = page.getByRole('button', { name: 'Enter Local Theater' });
        if (await loginButton.isVisible({ timeout: 2000 }).catch(() => false)) {
            await loginButton.click();
        }
    }
    */

    // Clean up dummy file
    // Clean up dummy file
    try {
        fs.unlinkSync(filePath);
    } catch {
        // Ignore
    }
}


/**
 * Ensures a scene with a specific name exists. If not, creates it.
 * @param {import('@playwright/test').Page} page
 * @param {string} sceneName
 */
export async function ensureSceneWithSpecificNameExists(page, sceneName) {
    console.log(`[ensureSceneWithSpecificNameExists] Checking for scene: ${sceneName}`);

    // check if valid scene name (no spaces, lowercase)
    // The app might enforce constraints, but for now we assume input is valid or we sanitize it if needed.
    // Ideally we match what the app expects.

    // 1. Check if we are in list view and if the scene exists
    // We assume we are NOT in detail view for this check, or we might need to go to list first.
    // Let's ensure we are at the list view.
    await goToSceneList(page);

    const sceneItem = page.locator(`[data-testid="item-${sceneName}"]`);
    if (await sceneItem.isVisible({ timeout: 3000 }).catch(() => false)) {
        console.log(`[ensureSceneWithSpecificNameExists] Scene "${sceneName}" found. Clicking it...`);
        await sceneItem.click();
        await page.waitForSelector('canvas, [data-testid="scene-detail-view"]', { timeout: 15000 });
        return;
    }

    console.log(`[ensureSceneWithSpecificNameExists] Scene "${sceneName}" not found. Creating it...`);

    // 2. Open Create Dialog
    const createBtn = page.locator('[data-testid="create-item-button"]');
    await createBtn.click();

    // 3. Select "Upload Scene"
    const uploadOption = page.locator('[data-testid="create-option-upload-scene"]');
    await uploadOption.click();

    // 4. Fill form
    await page.fill('#scene-name', sceneName);

    // 5. Create dummy 1x1 PNG if needed (borrowing logic from ensureSceneExists)
    const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const filePath = path.join(process.cwd(), 'temp-scene-check.png');
    fs.writeFileSync(filePath, Buffer.from(dummyPngBase64, 'base64'));

    // 6. Upload file
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(filePath);

    // 7. Submit
    const submitBtn = page.locator('[data-testid="upload-scene-submit"]');
    await submitBtn.click();

    // 8. Wait for detail view
    await page.waitForSelector('canvas, [data-testid="scene-detail-view"], [data-testid="sprite-review-proceed"]', { timeout: 30000 });

    // Handle Sprite Review if it appears
    const proceedBtn = page.locator('[data-testid="sprite-review-proceed"]');
    if (await proceedBtn.isVisible()) {
        await proceedBtn.click();
        await page.waitForSelector('canvas, .scene-detail-visual-wrapper', { timeout: 15000 });
    }

    console.log(`[ensureSceneWithSpecificNameExists] Scene "${sceneName}" created and loaded.`);

    // Clean up
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

/**
 * Navigates back to the scene list if in a detail view.
 * @param {import('@playwright/test').Page} page
 */
export async function goToSceneList(page) {
    const isDetailView = await page.locator('canvas, .scene-detail-visual-wrapper').isVisible().catch(() => false);
    if (!isDetailView) return;

    console.log('[goToSceneList] In detail view, navigating back to list...');
    const backBtn = page.locator('button[title="Create/Open a Scene"]');
    if (await backBtn.isVisible()) {
        await backBtn.click();
        await page.waitForSelector('[data-testid^="item-"]', { timeout: 10000 });
    } else {
        // Fallback: Logo or just try navigating to /
        await page.goto('/');
    }
}

/**
 * Opens the first available scene, handling SPA states (already open vs list view).
 * @param {import('@playwright/test').Page} page
 */
export async function openFirstScene(page) {
    // Check if we are already in scene detail view
    const isDetailView = await page.locator('canvas').isVisible().catch(() => false);
    if (isDetailView) {
        console.log('[openFirstScene] Already in detail view.');
        return;
    }

    // Check if we are in list view
    const sceneItem = page.locator('[data-testid^="item-"]').first();
    if (await sceneItem.isVisible()) {
        console.log('[openFirstScene] In list view, clicking first item...');
        await sceneItem.click();
        // Wait for usage
        await page.waitForSelector('canvas', { timeout: 15000 });
    } else {
        console.warn('[openFirstScene] Neither canvas nor scene list item found. Might require ensureSceneExists() first.');
    }
}
