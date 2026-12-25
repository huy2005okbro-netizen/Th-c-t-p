import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';

// Không ghi request đăng nhập/cookie vào trace, video hoặc ảnh lỗi tự động.
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const local = parse(readFileSync('apps/api/.env', 'utf8'));
const password = local.SEED_DEMO_PASSWORD;
if (!password) throw new Error('Cần SEED_DEMO_PASSWORD cục bộ; không đưa giá trị vào log.');

async function signIn(page: Page, identifier: string, secret = password) {
  await page.goto('/dang-nhap');
  await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeEnabled();
  await page.getByLabel('Email hoặc tên đăng nhập', { exact: true }).fill(identifier);
  // Gán qua DOM tránh đưa giá trị mật khẩu vào action log của fill().
  await page.locator('#password').evaluate((input, value) => { (input as HTMLInputElement).value = value; }, secret);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
}

test('Email mẫu ADMIN: đăng nhập, hồ sơ, danh sách tài khoản và đăng xuất', async ({ page }) => {
  await signIn(page, 'quantri@nutrinest.test');
  await expect(page).toHaveURL(/\/bang-dieu-khien\/quan-tri$/);
  await expect(page.getByRole('region', { name: 'Tài khoản đang đăng nhập' })).toContainText('Quản trị hệ thống');
  await expect(page.getByRole('region', { name: 'Số liệu trong phạm vi được phép' })).toBeVisible();
  expect((await page.evaluate(() => document.cookie)).includes('nutrinest_session')).toBe(false);
  expect(await page.evaluate(() => Object.keys(localStorage).length)).toBe(0);
  const cookies = await page.context().cookies();
  const session = cookies.find((cookie) => cookie.name === 'nutrinest_session');
  expect(!!session?.httpOnly && session.sameSite === 'Lax').toBe(true);
  await page.getByRole('region', { name: 'Tài khoản đang đăng nhập' }).getByRole('link', { name: 'Hồ sơ cá nhân', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible();
  await expect(page.locator('.bang-ho-so')).toContainText('Quản trị hệ thống');
  await page.getByRole('navigation', { name: 'Điều hướng chức năng' }).getByRole('link', { name: 'Tài khoản và vai trò', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tài khoản và vai trò' })).toBeVisible();
  expect(await page.locator('tbody tr').count()).toBeGreaterThanOrEqual(6);
  await expect(page.locator('table').getByRole('cell', { name: /quantri@nutrinest.test/ })).toBeVisible();
  await page.screenshot({ path: 'artifacts/buoi-5-admin.png', fullPage: true });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/dang-nhap\?reason=logout/);
  await expect(page.getByRole('status')).toContainText('đăng xuất an toàn');
});

test('Sai mật khẩu và tài khoản không tồn tại: thông báo chung, ô mật khẩu được xóa', async ({ page }) => {
  for (const identifier of ['quantri@nutrinest.test', 'khongtontai-browser@nutrinest.test']) {
    await signIn(page, identifier, 'incorrect-test-value');
    await expect(page.locator('.login-form').getByRole('alert')).toHaveText('Email hoặc tên đăng nhập và mật khẩu không đúng.');
    await expect(page.locator('#password')).toHaveValue('');
    await expect(page).toHaveURL(/dang-nhap/);
  }
});

test('Phụ huynh đăng nhập bằng username; bị chặn trang/API quản trị; cookie cũ bị thu hồi', async ({ page }) => {
  await signIn(page, ' PHUHUYNH ');
  await expect(page).toHaveURL(/bang-dieu-khien\/phu-huynh/);
  await expect(page.getByRole('link', { name: 'Tài khoản và vai trò', exact: true })).toHaveCount(0);
  await page.goto('/quan-tri');
  await expect(page).toHaveURL(/khong-co-quyen/);
  await expect(page.getByRole('heading', { name: 'Bạn không có quyền truy cập' })).toBeVisible();
  await page.goto('/tai-khoan');
  const cookie = (await page.context().cookies()).find((value) => value.name === 'nutrinest_session');
  expect(!!cookie).toBe(true);
  const forbidden = await page.request.get('http://localhost:3001/api/accounts');
  expect(forbidden.status()).toBe(403);
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/reason=logout/);
  const replay = await page.request.get('http://localhost:3001/api/auth/me', { headers: { Cookie: `nutrinest_session=${cookie!.value}` } });
  expect(replay.status()).toBe(401);
  await page.goto('/tai-khoan');
  await expect(page).toHaveURL(/dang-nhap\?reason=session/);
  await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toHaveCount(0);
});

test('Trang riêng và cookie giả đều yêu cầu đăng nhập lại; biểu mẫu kiểm tra trường bắt buộc', async ({ page }) => {
  for (const path of ['/tong-quan', '/tai-khoan', '/quan-tri']) {
    await page.goto(path); await expect(page).toHaveURL(/dang-nhap/);
  }
  await page.context().addCookies([{ name: 'nutrinest_session', value: 'invalid', url: 'http://localhost:3000' }]);
  await page.goto('/tong-quan'); await expect(page).toHaveURL(/dang-nhap/);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  expect(await page.locator('#identifier').evaluate((input) => (input as HTMLInputElement).validity.valueMissing)).toBe(true);
  await expect(page.locator('.login-form').getByRole('alert')).toContainText('Vui lòng nhập');
  await page.goto('/dang-nhap');
  await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeEnabled();
  await expect(page.locator('.login-form')).toHaveAttribute('method', 'post');
  await page.screenshot({ path: 'artifacts/buoi-5-dang-nhap.png', fullPage: true });
});

test('Mobile: đăng nhập bằng username giáo viên và bố cục không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dang-nhap');
  await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeEnabled();
  await expect(page.getByRole('heading', { name: 'Đăng nhập NutriNest' })).toBeVisible();
  await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
  await expect(page.locator('#password')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Ẩn mật khẩu' }).click();
  await page.screenshot({ path: 'artifacts/buoi-5-dang-nhap-mobile.png', fullPage: true });
  await signIn(page, 'giaovien');
  await expect(page).toHaveURL(/bang-dieu-khien\/giao-vien/);
  await expect(page.getByRole('region', { name: 'Tài khoản đang đăng nhập' })).toContainText('Giáo viên');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/reason=logout/);
});

test('Mất kết nối API đăng nhập: thông báo rõ ràng và không chuyển vào trang riêng', async ({ page }) => {
  await page.route('**/api/auth/login', (route) => route.fulfill({ status: 503, json: { message: 'Chưa kết nối được dịch vụ đăng nhập. Vui lòng thử lại sau.' } }));
  await signIn(page, 'quantri', 'network-test-only');
  await expect(page.locator('.login-form').getByRole('alert')).toContainText('Chưa kết nối được dịch vụ đăng nhập');
  await expect(page).toHaveURL(/dang-nhap/);
  await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeEnabled();
});

test('Kiểm tra phiên nền không ghi đè thông báo đăng xuất khi hai request chạy đồng thời', async ({ page }) => {
  await signIn(page, 'giaovien');
  await expect(page).toHaveURL(/bang-dieu-khien\/giao-vien/);
  let notifyRevoked!: () => void;
  let finishLogout!: () => void;
  const revoked = new Promise<void>((resolve) => { notifyRevoked = resolve; });
  const release = new Promise<void>((resolve) => { finishLogout = resolve; });
  await page.route('**/api/auth/logout', async (route) => {
    const response = await route.fetch();
    notifyRevoked();
    await release;
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await revoked;
  const checked = page.waitForResponse((response) => response.url().endsWith('/api/auth/me') && response.status() === 401);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await checked;
  await expect(page).toHaveURL(/bang-dieu-khien\/giao-vien/);
  finishLogout();
  await expect(page).toHaveURL(/reason=logout/);
});
