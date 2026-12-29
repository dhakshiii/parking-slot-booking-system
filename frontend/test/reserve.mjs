// Against a fresh H2 demo server, exercise the actual browser -> REST -> JPA path.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

await mkdir('target', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const [width, height, name] of [[1280, 900, 'desktop'], [390, 844, 'mobile']]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'en-IN' });
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => console.error(error.message));
    page.on('response', r => { if (r.status() >= 400) console.error(r.status(), r.url()); });
    await page.goto('http://127.0.0.1:4173/');
    await page.getByText('9 of 12 free').waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: 'target/' + name + '.png', fullPage: true });

    await page.getByLabel('A06 EV available').click();
    await page.getByLabel('Duration').selectOption('90');
    await page.getByText('₹120', { exact: true }).waitFor();
    const input = page.getByLabel('Vehicle number');
    await input.fill('bad');
    await page.getByRole('button', { name: 'Reserve A06' }).click();
    await page.getByRole('alert').waitFor();
    await input.fill('TN 00 AB 1234');
    const created = page.waitForResponse(r => r.url().endsWith('/api/bookings') && r.status() === 201);
    await page.getByRole('button', { name: 'Reserve A06' }).click();
    assert.equal((await (await created).json()).total, 120);
    await page.getByText('Reserved', { exact: true }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'My bookings' }).click();
    await page.getByRole('button', { name: 'Cancel booking' }).click();
    await page.getByText('Confirm cancellation').click();
    await page.getByText('Cancelled', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Find parking' }).click();
    await page.getByLabel('A06 EV available').waitFor();
    console.log(name + ' passed availability, fee, validation, booking, reload and cancellation');
    await page.close();
  }
} finally {
  await browser.close();
}
