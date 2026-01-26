import { test, expect } from '@playwright/test';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import { ensureSceneExists } from './utils.js';

test.describe('CSS Compliance & Contrast', () => {

    test.beforeEach(async ({ page }) => {
        // Ensure user is logged in and app is ready
        await page.goto('/');
        await ensureSceneExists(page);
    });

    test('Static Code Analysis (ADE_check_css_compliance)', async () => {
        // Verify script exists
        // We assume CWD is src/web (where tests are run)
        // So path to agent_env is ../../agent_env
        const scriptPath = path.resolve(process.cwd(), '../../agent_env/bin/ADE_check_css_compliance.py');
        expect(fs.existsSync(scriptPath)).toBeTruthy();

        let output = '';
        try {
            // Run the script. If it exits with 0, success.
            // If it exits with 1 (issues found), it throws.
            // IMPORTANT: Run from project root so the script finds 'src/web/src'
            const projectRoot = path.resolve(process.cwd(), '../..');
            output = execSync(`python3 ${scriptPath}`, { encoding: 'utf-8', cwd: projectRoot });
        } catch (error) {
            // Script failed (found issues), which is what we expect *currently*
            output = error.stdout || '';
            console.log('Compliance Script Output (Expected Failure):', output);
        }

        // We expect the script to report success now that we have fixed the issues
        expect(output).toContain('All checks passed!');
        expect(output).not.toContain('Issues found - validation failed');
    });

    test('Runtime Contrast Check (Settings Menu)', async ({ page }) => {
        // Open Settings
        // Using title="Settings" which should be present on the Button
        const settingsBtn = page.locator('button[title="Settings"]');
        await expect(settingsBtn).toBeVisible();
        await settingsBtn.click();

        // Check for the "Contrast" label in the dropdown
        const contrastLabel = page.getByText('Contrast', { exact: true });
        await expect(contrastLabel).toBeVisible();

        // Check computed background color of the dropdown content
        // The dropdown content usually has role="menu"
        const dropdown = page.locator('[role="menu"]');
        await expect(dropdown).toBeVisible();

        const bg = await dropdown.first().evaluate((el) => {
            return window.getComputedStyle(el).backgroundColor;
        });
        console.log('Dropdown Background:', bg);

        // Ensure it's not transparent (rgba(0,0,0,0))
        expect(bg).not.toBe('rgba(0, 0, 0, 0)');
        expect(bg).not.toBe('transparent');
    });
});
