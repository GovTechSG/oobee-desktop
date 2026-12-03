import { _electron as electron } from 'playwright';
import { expect } from '@playwright/test';
import common from "./common.js";
import fs from 'fs';
import { execSync } from 'child_process';
import os from 'os';
import path from 'path';

// The scans run against a small local site (tests/fixtures), started by
// Playwright's `webServer` (see playwright.config.js), so no internet is needed.
const sitePort = process.env.OOBEE_TEST_PORT || '4173';
const siteUrl = `http://127.0.0.1:${sitePort}`;
const websiteUrl = `${siteUrl}/index.html`;
// The engine refuses to read a sitemap from a local/loopback address (SSRF protection), so the
// sitemap tests cannot use the local site, so they only run when OOBEE_TEST_SITEMAP_URL is set.
const sitemapUrl = process.env.OOBEE_TEST_SITEMAP_URL;
const cappedPages = '1';

// Same locations the app uses (public/electron/constants.js). The test needs the
// Oobee engine (Oobee Backend/oobee/dist/cli.js) to be installed already.
const engineCliCandidates = () => {
    const backendDirs = os.platform() === 'win32'
        ? [
            path.join(process.cwd(), '..', 'Oobee Backend'),
            path.join(process.env.APPDATA || '', 'Oobee Desktop', 'Oobee Backend'),
            path.join(process.env.PROGRAMFILES || '', 'Oobee Desktop', 'Oobee Backend'),
        ]
        : [path.join(os.homedir(), 'Library', 'Application Support', 'Oobee', 'Oobee Backend')];
    return backendDirs.map((dir) => path.join(dir, 'oobee', 'dist', 'cli.js'));
};

// Fail early with a clear message. Without the engine the app tries to download
// it on first launch, so the test would hang for minutes and then time out.
// Set OOBEE_TEST_SKIP_ENGINE_CHECK=1 if you want the app to set up the engine itself.
const assertEngineInstalled = () => {
    if (process.env.OOBEE_TEST_SKIP_ENGINE_CHECK === '1') return;
    const candidates = engineCliCandidates();
    if (candidates.some((p) => fs.existsSync(p))) return;
    throw new Error([
        'Oobee engine not found. The scan tests need it installed first.',
        'Looked for dist/cli.js at:',
        ...candidates.map((p) => `  - ${p}`),
        'To fix: install the Oobee engine (portable backend) on this machine, for example by running',
        'the Oobee Desktop installer once, or see scripts/fetch-backend-mac.sh and INSTALLATION.md.',
        'To let the app set up the engine itself instead, set OOBEE_TEST_SKIP_ENGINE_CHECK=1.',
    ].join('\n'));
};

// The app writes each scan into its export folder (userData.txt -> exportDir).
const getExportDir = () => {
    const userDataFile = os.platform() === 'win32'
        ? path.join(process.env.APPDATA || '', 'Oobee', 'userData.txt')
        : path.join(os.homedir(), 'Library', 'Application Support', 'Oobee', 'userData.txt');
    try {
        const exportDir = JSON.parse(fs.readFileSync(userDataFile, 'utf8')).exportDir;
        if (exportDir) return exportDir;
    } catch (error) {
        // No settings file yet: the app falls back to its default folder.
    }
    return path.join(os.homedir(), 'Documents', 'Oobee');
};

// Counts the issues of the newest scan that finished after `startedAtMs`.
// Each scan folder in the export dir has a report.csv with one row per issue
// (the 4th column is the severity: mustFix, goodToFix or needsReview).
const getIssueCounts = async (startedAtMs) => {
    const exportDir = getExportDir();
    const counts = { mustFix: 0, goodToFix: 0, needsReview: 0 };
    await expect.poll(() => {
        if (!fs.existsSync(exportDir)) return null;
        const newest = fs.readdirSync(exportDir)
            .map((name) => path.join(exportDir, name, 'report.csv'))
            .filter((file) => fs.existsSync(file) && fs.statSync(file).mtimeMs >= startedAtMs)
            .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
        if (!newest) return null;
        counts.mustFix = counts.goodToFix = counts.needsReview = 0;
        for (const line of fs.readFileSync(newest, 'utf8').split('\n')) {
            const match = line.match(/^"[^"]*","[^"]*","[^"]*","(mustFix|goodToFix|needsReview)"/);
            if (match) counts[match[1]] += 1;
        }
        return newest;
    }, { timeout: 30000, message: `No new scan results (report.csv) found in ${exportDir}` }).not.toBeNull();
    return counts;
};

const loadMessages = (language) =>
    JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'i18n', 'locales', `${language}.json`), 'utf8'));

// Starts the app in `language` and returns its main window. The language is forced with
// OOBEE_DESKTOP_LANGUAGE (public/electron/localeManager.js) so results do not depend on the OS language.
// `t` is that language's messages (src/i18n/locales/<language>.json), for locating translated text.
const launchApp = async ({ language = 'en' } = {}) => {
    assertEngineInstalled();
    const t = loadMessages(language);

    const electronApp = await electron.launch({
        args: ['public/electron/main.js'],
        // OOBEE_SMOKE_TEST: the app and the engine it starts send no Sentry telemetry (constants.isSmokeTest).
        env: { ...process.env, OOBEE_DESKTOP_LANGUAGE: language, OOBEE_SMOKE_TEST: '1' },
    });
    const appProcess = electronApp.process();

    // Always close the app, even when a step fails. A left-over app makes Playwright
    // wait 5 minutes for the worker to exit.
    const close = async () => {
        await Promise.race([
            electronApp.close().catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 15000)),
        ]);
        try { appProcess.kill('SIGKILL'); } catch (error) { /* already exited */ }
        if (process.env.CI) {
            // The app starts the engine (node + browser) as child processes. If they outlive the
            // test, the Playwright worker cannot exit and waits 5 minutes. Only done on CI so it
            // never touches scans running on a developer's machine.
            try {
                if (os.platform() === 'win32') {
                    // The search text is split so this command's own command line does not match it.
                    const script = "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like ('*Oobee Back' + 'end*') -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }";
                    execSync(`powershell -NoProfile -Command "${script}"`);
                } else {
                    execSync("pkill -f 'Oobee Backend' || true");
                }
            } catch (error) { /* nothing to kill */ }
        }
    };

    try {
        // Get first window that app opens
        const launchWindow = await electronApp.firstWindow();

        await Promise.resolve(
            launchWindow.locator('#loading-spinner').waitFor()
        ).catch(() => {});

        const isCheckForUpdate = await Promise.any([
            launchWindow.getByRole('heading', {name: t['launch.checkingUpdates']}).waitFor().then(() => {return true}),
            launchWindow.getByRole('heading', {name: t['launch.settingUp']}).waitFor().then(() => {return false}),
            launchWindow.getByRole('heading', {name: t['launch.updatingApplication']}).waitFor().then(() => {return false}),
        ]).catch(() => {});

        if (isCheckForUpdate) {
            await Promise.resolve(
                launchWindow.getByRole('heading', {name: t['launch.newUpdateAvailable']}).waitFor().then(async () => {
                        await validatePromptUpdateElements(launchWindow, t);
                        // Postpone: tests must never update the installed app or engine.
                        await launchWindow.getByRole('button', {name: t['common.later']}).click();
                    }
                )
        ).catch(() => {});
       }

        const mainWindow = await electronApp.waitForEvent('window', {timeout: 300000});
        return { electronApp, mainWindow, t, close };
    } catch (error) {
        await close();
        throw error;
    }
}

// options.page: scan one page of the local site (for example 'bad.html') instead of index.html / sitemap.xml.
// options.expectIssues: true = the scan must report Must Fix issues, false = it must report none.
const testHappyFlow = async (scanType, deviceType, options = {}) => {
    const startedAtMs = Date.now();
    const { mainWindow, close } = await launchApp();

    try {
        // Home Page
        await common.validateHomePageElements(mainWindow); 
    
        // Init Scan Form
        await mainWindow.locator('#url-input').click();
        const url = options.page
            ? `${siteUrl}/${options.page}`
            : (scanType == "Website crawler") ? websiteUrl : sitemapUrl;
        await mainWindow.locator('#url-input').fill(url);
        await mainWindow.getByRole('button', { name: 'capped at 100 pages' }).click();
        await common.validatePageLimitElements(mainWindow);
        await mainWindow.getByLabel('pages').click();
        await mainWindow.getByLabel('pages').fill(`${cappedPages}`); 
        await mainWindow.getByRole('button', { name: `capped at ${cappedPages} page` }).click();
    
        // Advanced Scan Options
        await mainWindow.getByRole('button', { name: 'Advanced scan options' }).click();
        await common.validateAdvancedPageOptionsLocator(mainWindow);
        await (mainWindow.locator('#scan-type-dropdown')).selectOption(scanType);
        await (mainWindow.locator('#viewport-type-dropdown')).selectOption(deviceType);
  
        // Start Scan
        await mainWindow.getByRole('button', { name: 'Scan', exact: true }).click();
  
        // Scan Page
        await common.validateScanPageElements(mainWindow);

        // Result Page 
       await expect(mainWindow.getByRole('heading', {name: 'Scan Completed'})).toBeVisible({timeout: 180000});
       await common.validateResultPageElements(mainWindow);

        // Issue counts (only when the test knows what the page should contain)
        if (options.expectIssues !== undefined) {
            const counts = await getIssueCounts(startedAtMs);
            if (options.expectIssues) {
                expect(counts.mustFix, `Expected Must Fix issues on ${url}, got ${JSON.stringify(counts)}`).toBeGreaterThan(0);
            } else {
                expect(counts.mustFix, `Expected no Must Fix issues on ${url}, got ${JSON.stringify(counts)}`).toBe(0);
            }
        }
    } finally {
        await close();
    }
}

const validatePromptUpdateElements = async (launchWindow, t) => {
   await expect(await launchWindow.getByText(t['launch.updateDesc'])).toBeVisible();
   await expect(await launchWindow.getByRole('button', {name: t['common.later']})).toBeVisible();
   await expect(await launchWindow.getByRole('button', {name: t['common.update']})).toBeVisible();
}
  
const validateHomePageElements = async (mainWindow) => {
    await expect(mainWindow.locator('#home-page')).toBeVisible(); 
    await expect(mainWindow.getByRole('img', { name: 'Logo of the GovTech Accessibility Enabling Team'})).toBeVisible();
    await expect(mainWindow.getByRole('heading', {name: 'Accessibility Site Scanner'})).toBeVisible();
    await expect(mainWindow.getByText('Enter your URL to get started')).toBeVisible();
    await expect(mainWindow.locator('#url-input')).toBeVisible(); 
    await expect(mainWindow.locator('#url-input')).toBeEditable(); 
    await expect(await mainWindow.getByRole('button', { name: 'capped at 100 pages' })).toBeVisible();
    await expect(await mainWindow.getByRole('button', { name: 'Scan', exact: true })).toBeVisible();
    await expect(mainWindow.getByRole('button', { name: 'Advanced scan options' })).toBeVisible();
}
  
const validatePageLimitElements = async (mainWindow) => {
    await expect(await mainWindow.getByLabel('pages')).toBeVisible();
    await expect(await mainWindow.getByText('pages', { exact: true })).toBeVisible();
    await expect(await mainWindow.getByText('pages', { exact: true })).toBeEditable();
}
  
const validateAdvancedPageOptionsLocator = async (mainWindow) => {
    await expect(mainWindow.getByText('Scan Type:')).toBeVisible();
    await expect(mainWindow.locator('#scan-type-dropdown')).toBeVisible();
    await expect(mainWindow.locator('#scan-type-dropdown')).toBeEditable();
    await expect(mainWindow.getByText('Viewport:')).toBeVisible();
    await expect(mainWindow.locator('#viewport-type-dropdown')).toBeVisible();
    await expect(mainWindow.locator('#viewport-type-dropdown')).toBeEditable();
    // The "Scan in background" option is commented out in the app (AdvancedScanOptions.jsx),
    // so check an option that exists today instead.
    await expect(mainWindow.getByLabel('Include screenshots')).toBeVisible();
    await expect(mainWindow.getByLabel('Include screenshots')).toBeEditable();
}
  
const validateScanPageElements = async (mainWindow) => {
    // The scanning page no longer has a fixed heading, so check the page itself.
    // On a clean CI runner the first scan takes a while to start (form stays disabled), so wait longer.
    await expect(mainWindow.locator('#scanning-page')).toBeVisible({timeout: 120000});
}
  
const validateResultPageElements = async (mainWindow) => {
    await expect(mainWindow.getByRole('button', { name: 'View report' })).toBeVisible({timeout: 60000});
    await expect(mainWindow.getByRole('link', { name: 'Back To Home' })).toBeVisible();
}

const commons = {
    launchApp,
    testHappyFlow,
    validateAdvancedPageOptionsLocator,
    validateHomePageElements,
    validatePageLimitElements, 
    validatePromptUpdateElements,
    validateResultPageElements,
    validateScanPageElements,
  };
  
  export default commons;

