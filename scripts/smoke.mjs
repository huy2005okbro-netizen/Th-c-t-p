import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateEnvironment } = require('../apps/api/dist/config.js');
const web = process.env.WEB_URL ?? 'http://localhost:3000';
const api = process.env.API_URL ?? 'http://localhost:3001';
const exampleDatabase = { DATABASE_URL: 'postgresql://demo:unused@localhost:5432/nutrinest' };
let passed = 0;

async function check(name, run) {
  await run();
  passed += 1;
  console.log(`PASS ${name}`);
}

try {
  await check('Environment: defaults and custom origins', () => {
    assert.equal(validateEnvironment(exampleDatabase).PORT, 3001);
    const config = validateEnvironment({ ...exampleDatabase, PORT: '3010', CORS_ORIGINS: 'http://localhost:3000, https://example.com' });
    assert.equal(config.PORT, 3010);
    assert.deepEqual(config.CORS_ORIGINS, ['http://localhost:3000', 'https://example.com']);
  });

  await check('Environment: reject invalid ports and CORS origins', () => {
    for (const port of ['0', '-1', 'abc', '65536', '3001.5', '']) {
      assert.throws(() => validateEnvironment({ ...exampleDatabase, PORT: port }));
    }
    for (const origin of ['', '*', 'file:///tmp', 'http://localhost:3000/', 'https://example.com/path', 'https://example.com,']) {
      assert.throws(() => validateEnvironment({ ...exampleDatabase, CORS_ORIGINS: origin }));
    }
    assert.throws(() => validateEnvironment({ ...exampleDatabase, NODE_ENV: 'invalid' }));
    for (const databaseUrl of ['', 'invalid', 'http://localhost/db', 'postgresql://localhost/db', 'postgresql://user@localhost/']) {
      assert.throws(() => validateEnvironment({ DATABASE_URL: databaseUrl }));
    }
    for (const hours of ['0', '25', '1.5', 'invalid']) assert.throws(() => validateEnvironment({ ...exampleDatabase, AUTH_SESSION_HOURS: hours }));
    assert.equal(validateEnvironment({ ...exampleDatabase, NODE_ENV: 'production' }).AUTH_COOKIE_SECURE, true);
    assert.throws(() => validateEnvironment({ ...exampleDatabase, NODE_ENV: 'production', AUTH_COOKIE_SECURE: 'false' }));
  });

  await check('GET /api/health: HTTP 200, JSON contract, fresh timestamp, no cache', async () => {
    const response = await fetch(`${api}/api/health`, { signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /application\/json/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const body = await response.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'nutrinest-api');
    assert.equal(body.version, '0.1.0');
    assert.deepEqual(body.database, { status: 'up', provider: 'postgresql' });
    assert.equal(typeof body.uptime, 'number');
    assert.ok(body.uptime >= 0);
    assert.ok(Math.abs(Date.now() - Date.parse(body.timestamp)) < 10000);
    console.log(JSON.stringify(body, null, 2));
  });

  await check('CORS: allow Web origin and 127.0.0.1', async () => {
    for (const origin of [web, 'http://127.0.0.1:3000']) {
      const response = await fetch(`${api}/api/health`, { headers: { Origin: origin } });
      assert.equal(response.headers.get('access-control-allow-origin'), origin);
      assert.match(response.headers.get('vary'), /Origin/);
      assert.equal(response.headers.get('access-control-allow-credentials'), null);
    }
  });

  await check('CORS: OPTIONS preflight', async () => {
    const response = await fetch(`${api}/api/health`, {
      method: 'OPTIONS',
      headers: { Origin: web, 'Access-Control-Request-Method': 'GET' },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), web);
    assert.match(response.headers.get('access-control-allow-methods'), /GET/);
  });

  await check('CORS: do not grant untrusted origins', async () => {
    const response = await fetch(`${api}/api/health`, { headers: { Origin: 'https://untrusted.example' } });
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  });

  await check('Unknown API route returns 404', async () => {
    assert.equal((await fetch(`${api}/api/missing`)).status, 404);
  });

  await check('Web: HTTP 200, Vietnamese HTML, page content and JavaScript assets', async () => {
    const response = await fetch(web, { signal: AbortSignal.timeout(30000) });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /lang="vi"/);
    assert.match(html, /Chào mừng đến với NutriNest/);
    assert.match(html, /Phản hồi từ API/);
    assert.match(html, /_next\/static\//);
  });

  await check('Database health: a real PostgreSQL query', async () => {
    const response = await fetch(`${api}/api/health/database`, { signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, 'ok');
    assert.deepEqual(body.database, { status: 'up', provider: 'postgresql' });
  });

  await check('GET /api/roles: six Vietnamese roles read through Prisma', async () => {
    const response = await fetch(`${api}/api/roles`);
    assert.equal(response.status, 200);
    const roles = await response.json();
    assert.equal(roles.length, 6);
    assert.deepEqual(roles.map((role) => role.code).sort(), ['SYSTEM_ADMIN', 'SCHOOL_ADMIN', 'NUTRITIONIST', 'KITCHEN_STAFF', 'TEACHER', 'PARENT'].sort());
    assert.ok(roles.every((role) => role.name && role.description && !('passwordHash' in role)));
  });

  console.log(`\n${passed}/10 smoke checks passed against ${web} and ${api}.`);
} catch (error) {
  console.error(`FAIL after ${passed} checks:`, error);
  process.exitCode = 1;
}
