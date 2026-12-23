import { expect, test } from '@playwright/test';

const healthRoute = '**/api/health';
const connected = 'Kết nối thành công';

test('Desktop: real API connection, retry, response and screenshot', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const responsePromise = page.waitForResponse((response) => response.url().endsWith('/api/health'));
  await page.goto('/');
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  expect((await response.json()).service).toBe('nutrinest-api');
  await expect(page.getByTestId('connection-status')).toHaveText(connected);
  await expect(page.getByTestId('api-response')).toContainText('"status": "ok"');
  await expect(page.getByTestId('api-response')).toContainText('"service": "nutrinest-api"');
  const retryResponse = page.waitForResponse((item) => item.url().endsWith('/api/health'));
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  expect((await retryResponse).status()).toBe(200);
  await expect(page.getByTestId('connection-status')).toHaveText(connected);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  await page.screenshot({ path: 'artifacts/nutrinest-desktop.png', fullPage: true, animations: 'disabled' });
  await testInfo.attach('desktop', { path: 'artifacts/nutrinest-desktop.png', contentType: 'image/png' });
});

test('Lost connection: show error and recover with real API', async ({ page }) => {
  await page.route(healthRoute, (route) => route.abort('connectionrefused'));
  await page.goto('/');
  await expect(page.getByTestId('connection-status')).toHaveText('Chưa kết nối được API');
  await expect(page.getByTestId('api-response')).not.toContainText('"status": "ok"');
  await page.screenshot({ path: 'artifacts/nutrinest-offline.png', fullPage: true, animations: 'disabled' });
  await page.unroute(healthRoute);
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(page.getByTestId('connection-status')).toHaveText(connected);
});

test('API HTTP error is displayed truthfully', async ({ page }) => {
  await page.route(healthRoute, (route) => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/');
  await expect(page.getByTestId('connection-status')).toHaveText('Chưa kết nối được API');
  await expect(page.getByText('API trả về HTTP 503.')).toBeVisible();
});

test('Reject malformed health response', async ({ page }) => {
  await page.route(healthRoute, (route) => route.fulfill({ json: { status: 'ok', service: 'another-api' } }));
  await page.goto('/');
  await expect(page.getByTestId('connection-status')).toHaveText('Chưa kết nối được API');
  await expect(page.getByText('Phản hồi API không đúng định dạng health.')).toBeVisible();
});

test('Request times out after 5 seconds and retry becomes available', async ({ page }) => {
  await page.route(healthRoute, () => { /* Leave request pending until the client aborts. */ });
  await page.goto('/');
  await expect(page.getByText('Yêu cầu quá thời gian chờ 5 giây.')).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('button', { name: 'Kiểm tra lại' })).toBeEnabled();
});

test('Automatically refresh the real health endpoint after 30 seconds', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await expect(page.getByTestId('connection-status')).toHaveText(connected);
  const refreshed = page.waitForResponse((response) => response.url().endsWith('/api/health'));
  await page.clock.fastForward(30000);
  expect((await refreshed).status()).toBe(200);
  await expect(page.getByTestId('connection-status')).toHaveText(connected);
});

test('Mobile: responsive layout, navigation, API and screenshot', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByTestId('connection-status')).toHaveText(connected);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Tổng quan' })).toBeVisible();
  await page.getByRole('button', { name: 'Đóng menu', exact: true }).last().click();
  await expect(page.getByRole('button', { name: 'Mở menu' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.sidebar')).not.toBeInViewport();
  await page.screenshot({ path: 'artifacts/nutrinest-mobile.png', fullPage: true, animations: 'disabled' });
  await testInfo.attach('mobile', { path: 'artifacts/nutrinest-mobile.png', contentType: 'image/png' });
});
