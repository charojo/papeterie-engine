#!/usr/bin/env node
/**
 * Merge frontend and backend license files into a single unified JSON file.
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const FRONTEND_LICENSES = path.join(PROJECT_ROOT, 'licenses', 'frontend-licenses.json');
const BACKEND_LICENSES = path.join(PROJECT_ROOT, 'licenses', 'backend-licenses.json');
const OUTPUT_FILE = path.join(PROJECT_ROOT, 'src', 'web', 'src', 'licenses.json');

function readJsonFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(content);
    } catch (error) {
        console.error(`Error reading ${filePath}:`, error.message);
        return {};
    }
}

function makePathRelative(absolutePath) {
    if (!absolutePath || typeof absolutePath !== 'string') {
        return absolutePath;
    }

    // Convert absolute path to relative from project root
    if (path.isAbsolute(absolutePath)) {
        const relativePath = path.relative(PROJECT_ROOT, absolutePath);
        return relativePath;
    }

    return absolutePath;
}

function mergeLicenses() {
    console.log('Merging license files...');

    // Read both license files
    const frontendLicenses = readJsonFile(FRONTEND_LICENSES);
    const backendLicenses = readJsonFile(BACKEND_LICENSES);

    // Add source field to frontend licenses and convert paths to relative
    const frontendWithSource = {};
    for (const [key, value] of Object.entries(frontendLicenses)) {
        frontendWithSource[key] = {
            ...value,
            path: makePathRelative(value.path),
            licenseFile: makePathRelative(value.licenseFile),
            source: 'frontend'
        };
    }

    // Backend licenses already have source field from Python script
    // Merge both objects
    const merged = {
        ...frontendWithSource,
        ...backendLicenses
    };

    // Write merged file
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(merged, null, 2), 'utf-8');

    const frontendCount = Object.keys(frontendLicenses).length;
    const backendCount = Object.keys(backendLicenses).length;
    const totalCount = Object.keys(merged).length;

    console.log(`✓ Merged ${frontendCount} frontend + ${backendCount} backend = ${totalCount} total licenses`);
    console.log(`✓ Output written to: ${OUTPUT_FILE}`);
}

// Run the merge
mergeLicenses();
