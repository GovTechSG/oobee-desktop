import { test } from '@playwright/test';
import common from "./common";

test('Sitemap Crawl - Desktop', async () => {
    // The engine refuses sitemaps on local addresses, so this needs a real, reachable sitemap.
    // Set OOBEE_TEST_SITEMAP_URL to run it (for example https://www.tech.gov.sg/sitemap.xml).
    test.skip(!process.env.OOBEE_TEST_SITEMAP_URL, 'Set OOBEE_TEST_SITEMAP_URL to run the sitemap scan tests');
    await common.testHappyFlow("Sitemap crawler", "Desktop");
});