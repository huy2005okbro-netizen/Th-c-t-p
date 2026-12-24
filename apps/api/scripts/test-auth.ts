import 'dotenv/config';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { verifyPassword } from '../src/auth/password';

const api = process.env.API_URL ?? 'http://localhost:3001';
const web = process.env.WEB_URL ?? 'http://localhost:3000';
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 }), log: [] });
const password = process.env.SEED_DEMO_PASSWORD;
const sessionHashes = new Set<string>();
const fixtureId = randomUUID();
const fixtureEmail = `auth-${fixtureId}@nutrinest.test`;
const temporaryPassword = ` ${randomBytes(24).toString('base64url')} `;
let passed = 0;
let current = 'Chuẩn bị tài khoản kiểm thử';
let fixtureCreated = false;
const tokenHash = (value: string) => createHash('sha256').update(value).digest('hex');
const safe = (value: unknown) => {
  if (Array.isArray(value)) { value.forEach(safe); return; }
  if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) {
    assert.ok(!/password|token|hash|sessionId|database_url/i.test(key)); safe(item);
  }
};
async function check(name: string, run: () => Promise<unknown> | unknown) {
  current = name; await run(); passed++; console.log(`ĐẠT ${passed}. ${name}`);
}
async function request(path: string, options: { method?: string; body?: unknown; cookie?: string; origin?: string; headers?: Record<string, string> } = {}) {
  const { method = 'GET', body, cookie, origin = web, headers = {} } = options;
  return fetch(`${api}/api${path}`, { method, redirect: 'manual', signal: AbortSignal.timeout(12000),
    headers: { ...(method === 'POST' ? { 'Content-Type': 'application/json', 'X-NutriNest-Request': '1', Origin: origin } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}
async function login(identifier: string, secret = password!, cookie?: string) {
  const response = await request('/auth/login', { method: 'POST', body: { identifier, password: secret }, cookie });
  const setCookie = response.headers.get('set-cookie');
  const sessionCookie = setCookie?.split(';')[0] ?? '';
  if (response.ok && sessionCookie) sessionHashes.add(tokenHash(sessionCookie.split('=')[1]));
  return { response, cookie: sessionCookie, body: await response.json() };
}

async function main() {
  assert.ok(password, 'Cần SEED_DEMO_PASSWORD cục bộ, không hiển thị giá trị.');
  const salt = randomBytes(16).toString('hex');
  await prisma.user.create({ data: { id: fixtureId, email: fixtureEmail, fullName: 'Kiểm thử xác thực tạm thời',
    passwordHash: `scrypt$${salt}$${scryptSync(temporaryPassword, salt, 64).toString('hex')}`, isActive: false,
    roles: { create: { roleCode: 'SYSTEM_ADMIN' } },
  } });
  fixtureCreated = true;
  const seedUser = await prisma.user.findUniqueOrThrow({ where: { email: 'quantri@nutrinest.test' }, select: { id: true, passwordHash: true } });
  await check('Scrypt tương thích hash cũ; từ chối sai mật khẩu/hash sai định dạng', async () => {
    assert.equal(await verifyPassword(password!, seedUser.passwordHash), true);
    assert.equal(await verifyPassword(`${password}x`, seedUser.passwordHash), false);
    assert.equal(await verifyPassword(password!, 'not-a-valid-hash'), false);
  });
  await check('Thiếu dữ liệu, sai kiểu, trường tự cấp quyền và mật khẩu quá dài → 400', async () => {
    for (const body of [{}, [], { identifier: 'x' }, { identifier: 'x', password: {} }, { identifier: 'x', password: 'x', roles: ['ADMIN'] }, { identifier: 'x', password: 'x'.repeat(1025) }]) {
      const response = await request('/auth/login', { method: 'POST', body }); assert.equal(response.status, 400); safe(await response.json());
    }
  });
  await check('Sai mật khẩu và tài khoản không tồn tại có cùng thông báo, không tạo cookie', async () => {
    const wrong = await login('quantri@nutrinest.test', `${password}x`);
    const missing = await login(`missing-${fixtureId}@nutrinest.test`, temporaryPassword);
    assert.equal(wrong.response.status, 401); assert.equal(missing.response.status, 401);
    assert.deepEqual(wrong.body, missing.body); assert.equal(wrong.cookie, ''); assert.equal(missing.cookie, ''); safe(wrong.body);
  });
  await check('Tài khoản bị khóa: đúng mật khẩu → 423, sai mật khẩu → 401', async () => {
    assert.equal((await login(fixtureEmail, temporaryPassword)).response.status, 423);
    assert.equal((await login(fixtureEmail, `${temporaryPassword}x`)).response.status, 401);
  });
  const fixtures = [['quantri','ADMIN'], ['bangiamhieu','PRINCIPAL'], ['dinhduong','NUTRITIONIST'], ['nhanvienbep','KITCHEN'], ['giaovien','TEACHER'], ['phuhuynh','PARENT']] as const;
  const cookies = new Map<string, string>();
  await check('Đăng nhập thật cả sáu vai trò, cookie HttpOnly và chỉ lưu SHA-256 trong DB', async () => {
    for (const [name, role] of fixtures) {
      const result = await login(`${name}@nutrinest.test`);
      assert.equal(result.response.status, 200); assert.deepEqual(result.body.account.roles.map((item: { code: string }) => item.code), [role]);
      safe(result.body); assert.equal(result.response.headers.get('cache-control'), 'no-store');
      const cookieHeader = result.response.headers.get('set-cookie')!;
      assert.match(cookieHeader, /HttpOnly/); assert.match(cookieHeader, /SameSite=Lax/); assert.match(cookieHeader, /Path=\//); assert.doesNotMatch(cookieHeader, /Domain=/i);
      const token = result.cookie.split('=')[1]; assert.match(token, /^[A-Za-z0-9_-]{43}$/);
      const row = await prisma.userSession.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } });
      assert.notEqual(row.tokenHash, token); assert.equal(row.revokedAt, null); cookies.set(role, result.cookie);
    }
  });
  await check('Email và tên đăng nhập không phân biệt hoa/thường, bỏ khoảng trắng định danh', async () => {
    for (const value of [' QUANTRI ', ' QUANTRI@NUTRINEST.TEST ']) { const result = await login(value); assert.equal(result.response.status, 200); safe(result.body); }
  });
  await check('API yêu cầu đăng nhập chặn thiếu cookie, token giả và cookie trùng', async () => {
    for (const cookie of ['', 'nutrinest_session=invalid', `nutrinest_session=${randomBytes(32).toString('base64url')}`, `${cookies.get('ADMIN')}; ${cookies.get('ADMIN')}`]) {
      assert.equal((await request('/auth/me', { cookie })).status, 401);
      assert.equal((await request('/accounts', { cookie })).status, 401);
    }
  });
  await check('Hồ sơ phiên lấy vai trò hiện tại từ PostgreSQL cho sáu vai trò', async () => {
    for (const [, role] of fixtures) { const response = await request('/auth/me', { cookie: cookies.get(role) }); assert.equal(response.status, 200); const body = await response.json(); safe(body); assert.equal(body.account.roles[0].code, role); }
  });
  await check('ADMIN xem tài khoản; năm vai trò còn lại đều nhận 403', async () => {
    for (const [, role] of fixtures) { const response = await request('/accounts', { cookie: cookies.get(role) }); assert.equal(response.status, role === 'ADMIN' ? 200 : 403); safe(await response.json()); }
  });
  await check('Chặn CSRF tại login/logout; yêu cầu bị từ chối không thu hồi phiên', async () => {
    for (const path of ['/auth/login', '/auth/logout']) {
      assert.equal((await request(path, { method: 'POST', cookie: cookies.get('ADMIN'), body: {}, origin: 'https://untrusted.example' })).status, 403);
      assert.equal((await request(path, { method: 'POST', body: {}, headers: { 'X-NutriNest-Request': '' } })).status, 403);
    }
    assert.equal((await request('/auth/me', { cookie: cookies.get('ADMIN') })).status, 200);
  });
  await check('Đăng xuất thu hồi DB, xóa cookie; token cũ bị từ chối; logout lặp an toàn', async () => {
    const cookie = cookies.get('PARENT')!;
    const response = await request('/auth/logout', { method: 'POST', cookie, body: {} }); assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie')!, /1970/);
    assert.ok((await prisma.userSession.findUniqueOrThrow({ where: { tokenHash: tokenHash(cookie.split('=')[1]) } })).revokedAt);
    assert.equal((await request('/auth/me', { cookie })).status, 401);
    assert.equal((await request('/auth/logout', { method: 'POST', cookie, body: {} })).status, 200);
    const page = await fetch(`${web}/tong-quan`, { headers: { Cookie: cookie }, redirect: 'manual' }); assert.equal(page.status, 307); assert.match(page.headers.get('location')!, /dang-nhap/);
  });
  await check('Đăng nhập lại xoay phiên và thu hồi cookie cũ của trình duyệt', async () => {
    const previous = cookies.get('ADMIN')!; const next = await login('quantri', password, previous);
    assert.equal(next.response.status, 200); assert.notEqual(next.cookie, previous);
    assert.equal((await request('/auth/me', { cookie: previous })).status, 401);
    assert.equal((await request('/auth/me', { cookie: next.cookie })).status, 200);
  });
  await check('Phiên hết hạn và phiên đã thu hồi đều nhận 401', async () => {
    for (const expired of [true, false]) {
      const token = randomBytes(32).toString('base64url'); const digest = tokenHash(token); sessionHashes.add(digest);
      await prisma.userSession.create({ data: { userId: fixtureId, tokenHash: digest, createdAt: new Date(Date.now() - 7200000), expiresAt: new Date(Date.now() + (expired ? -3600000 : 3600000)), revokedAt: expired ? null : new Date() } });
      assert.equal((await request('/auth/me', { cookie: `nutrinest_session=${token}` })).status, 401);
    }
  });
  await check('Khóa tài khoản đang có phiên chặn request tiếp theo và thu hồi phiên', async () => {
    await prisma.user.update({ where: { id: fixtureId }, data: { isActive: true } });
    const result = await login(fixtureEmail, temporaryPassword); assert.equal(result.response.status, 200);
    assert.equal((await request('/accounts', { cookie: result.cookie })).status, 200);
    await prisma.user.update({ where: { id: fixtureId }, data: { isActive: false } });
    assert.equal((await request('/auth/me', { cookie: result.cookie })).status, 423);
    assert.equal((await request('/accounts', { cookie: result.cookie })).status, 401);
    await prisma.user.update({ where: { id: fixtureId }, data: { isActive: true } });
    assert.equal((await request('/auth/me', { cookie: result.cookie })).status, 401);
  });
  await check('Vai trò thay đổi có hiệu lực ngay; không giữ quyền ADMIN trong cookie', async () => {
    const result = await login(fixtureEmail, temporaryPassword); assert.equal(result.response.status, 200);
    await prisma.userRole.deleteMany({ where: { userId: fixtureId } });
    await prisma.userRole.create({ data: { userId: fixtureId, roleCode: 'PARENT' } });
    assert.equal((await request('/accounts', { cookie: result.cookie })).status, 403);
    const me = await (await request('/auth/me', { cookie: result.cookie })).json(); assert.equal(me.account.roles[0].code, 'PARENT');
  });
  await check('Mật khẩu được giữ đúng khoảng trắng; dữ liệu cũ không bị rehash', async () => {
    assert.equal((await login(fixtureEmail, temporaryPassword.trim())).response.status, 401);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: seedUser.id } })).passwordHash, seedUser.passwordHash);
  });
  await check('Giới hạn định danh thử sai: lần thứ 11 nhận 429', async () => {
    const identifier = `rate-${fixtureId}@nutrinest.test`;
    for (let i = 0; i < 11; i++) assert.equal((await login(identifier, temporaryPassword)).response.status, i < 10 ? 401 : 429);
  });
  await check('Web chặn trang riêng khi chưa đăng nhập; proxy chặn nguồn lạ', async () => {
    for (const path of ['/tong-quan', '/tai-khoan', '/quan-tri']) { const response = await fetch(`${web}${path}`, { redirect: 'manual' }); assert.equal(response.status, 307); assert.match(response.headers.get('location')!, /dang-nhap/); }
    const response = await fetch(`${web}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-NutriNest-Request': '1', Origin: 'https://untrusted.example' }, body: '{}' }); assert.equal(response.status, 403);
  });
  await check('JSON sai, payload quá lớn và định dạng không hỗ trợ không làm lộ dữ liệu nhập', async () => {
    const headers = { 'Content-Type': 'application/json', 'X-NutriNest-Request': '1', Origin: web };
    const malformed = await fetch(`${api}/api/auth/login`, { method: 'POST', headers, body: '{"password":"sensitive-parser-test' });
    assert.equal(malformed.status, 400); assert.equal((await malformed.text()).includes('sensitive-parser-test'), false);
    const large = await fetch(`${api}/api/auth/login`, { method: 'POST', headers, body: JSON.stringify({ identifier: 'x', password: 'x'.repeat(9000) }) }); assert.equal(large.status, 413);
    assert.equal((await request('/auth/login', { method: 'POST', body: {}, headers: { 'Content-Type': 'text/plain' } })).status, 415);
  });
  await check('Tài khoản chưa được cấp vai trò không được tạo phiên đăng nhập', async () => {
    await prisma.userRole.deleteMany({ where: { userId: fixtureId } });
    const result = await login(fixtureEmail, temporaryPassword); assert.equal(result.response.status, 403); assert.equal(result.cookie, '');
  });
  console.log(`\n${passed}/${passed} nhóm xác thực đạt. Không hiển thị mật khẩu, cookie hoặc token.`);
}

main().catch(() => { console.error(`KHÔNG ĐẠT: ${current}. Chi tiết nhạy cảm được giữ khỏi log.`); process.exitCode = 1; }).finally(async () => {
  try {
    if (sessionHashes.size) await prisma.userSession.deleteMany({ where: { tokenHash: { in: [...sessionHashes] } } });
    if (fixtureCreated) {
      await prisma.userSession.deleteMany({ where: { userId: fixtureId } });
      await prisma.userRole.deleteMany({ where: { userId: fixtureId } });
      await prisma.user.delete({ where: { id: fixtureId, email: fixtureEmail } });
    }
  } catch { console.error('Cần kiểm tra dọn fixture xác thực; không xóa dữ liệu ngoài fixture do bài thử tạo.'); process.exitCode = 1; }
  await prisma.$disconnect();
});
