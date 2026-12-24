import 'dotenv/config';
import { mkdirSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import pg from 'pg';

let client;
try {
  const url = new URL(process.env.DATABASE_URL ?? '');
  const base = resolve(process.env.BACKUP_DIRECTORY ?? '../../backups');
  mkdirSync(base, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const prefix = join(base, `nutrinest-${stamp}`);
  const installRoot = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'PostgreSQL');
  const candidates = [process.env.PG_BIN, ...(existsSync(installRoot) ? readdirSync(installRoot).sort((a, b) => b.localeCompare(a, undefined, { numeric: true })).map((version) => join(installRoot, version, 'bin')) : [])].filter(Boolean);
  const bin = candidates.find((path) => existsSync(join(path, 'pg_dump.exe')));
  if (!bin) throw new Error('PG_BIN_NOT_FOUND');
  const environment = { ...process.env, PGHOST: url.hostname, PGPORT: url.port || '5432', PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password), PGDATABASE: decodeURIComponent(url.pathname.slice(1)) };
  execFileSync(join(bin, 'pg_dump.exe'), ['--format=custom', '--no-owner', '--no-privileges', '--file', `${prefix}.dump`], { env: environment, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 });
  execFileSync(join(bin, 'pg_restore.exe'), ['--list', `${prefix}.dump`], { stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 });
  client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
  await client.connect();
  const snapshot = { createdAt: new Date().toISOString(), tables: {} };
  const tables = (await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename <> '_prisma_migrations' ORDER BY tablename")).rows;
  let records = 0;
  for (const { tablename } of tables) {
    if (!/^[a-z_]+$/.test(tablename)) throw new Error('INVALID_TABLE_NAME');
    const primary = (await client.query("SELECT a.attname FROM pg_index i JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=ANY(i.indkey) WHERE i.indrelid=to_regclass($1) AND i.indisprimary ORDER BY a.attnum", [`public.${tablename}`])).rows.map((row) => row.attname);
    const rows = (await client.query(`SELECT to_jsonb(t) AS record FROM "${tablename}" t`)).rows.map((row) => row.record);
    snapshot.tables[tablename] = { primary, rows };
    records += rows.length;
  }
  writeFileSync(`${prefix}.baseline.json`, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`Đã sao lưu và kiểm tra pg_restore --list: ${prefix}.dump`);
  console.log(`Đã lưu mốc kiểm tra bảo toàn ${tables.length} bảng / ${records} bản ghi trong thư mục backups bị Git bỏ qua.`);
} catch {
  console.error('Sao lưu thất bại. Kiểm tra kết nối, quyền đọc database và PG_BIN; không hiển thị thông tin đăng nhập.');
  process.exitCode = 1;
} finally {
  await client?.end();
}
