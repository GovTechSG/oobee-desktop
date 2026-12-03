import { test, expect } from '@playwright/test';
import common from "./common";

// Smoke test: with the UI language set to Japanese, the home page and the
// advanced scan options render from ja.json instead of English.
test('Japanese UI - home page and advanced options', async () => {
    const { mainWindow, t, close } = await common.launchApp({ language: 'ja' });
    try {
        await expect(mainWindow.locator('#home-page')).toBeVisible();
        await expect(mainWindow.locator('html')).toHaveAttribute('lang', 'ja');
        await expect(mainWindow.getByRole('heading', { name: t['home.appTitle'] })).toBeVisible();
        await expect(mainWindow.getByRole('img', { name: t['home.logoAlt'] })).toBeVisible();
        await expect(mainWindow.getByRole('button', { name: t['common.scan'], exact: true })).toBeVisible();
        await expect(mainWindow.getByRole('heading', { name: 'Accessibility Site Scanner' })).toHaveCount(0);

        await mainWindow.getByRole('button', { name: t['advanced.toggle'] }).click();
        await expect(mainWindow.getByText(t['advanced.scanType'])).toBeVisible();
        await expect(mainWindow.getByText(t['advanced.viewport'])).toBeVisible();
        await expect(mainWindow.getByLabel(t['advanced.includeScreenshots'])).toBeVisible();
    } finally {
        await close();
    }
});
