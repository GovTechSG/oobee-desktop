import { test } from '@playwright/test';
import common from "./common";

// Scan one page with known problems and one without, and check the issue count.
// A scan that "finishes" but finds nothing (or flags a clean page) fails here.

test('Page with known problems reports Must Fix issues', async () => {
    await common.testHappyFlow("Website crawler", "Desktop", { page: 'bad.html', expectIssues: true });
});

test('Accessible page reports no Must Fix issues', async () => {
    await common.testHappyFlow("Website crawler", "Desktop", { page: 'good.html', expectIssues: false });
});
