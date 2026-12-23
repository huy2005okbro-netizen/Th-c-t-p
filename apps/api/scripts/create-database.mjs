import 'dotenv/config';
import pg from 'pg';

let client;
try {
  if (!process.env.DATABASE_URL) throw new Error('MISSING_DATABASE_URL');
  const url = new URL(process.env.DATABASE_URL);
  const database = decodeURIComponent(url.pathname.slice(1));
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(database)) {
    throw new Error('INVALID_DATABASE_URL');
  }
  if (['postgres', 'template0', 'template1'].includes(database)) throw new Error('SYSTEM_DATABASE_NOT_ALLOWED');
  url.pathname = '/postgres';
  url.searchParams.delete('schema');
  client = new pg.Client({ connectionString: url.toString(), connectionTimeoutMillis: 5000 });
  await client.connect();
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
  if (exists.rowCount) {
    console.log(`Database ${database} đã tồn tại; giữ nguyên dữ liệu.`);
  } else {
    // The identifier is validated above; values cannot parameterize CREATE DATABASE.
    await client.query(`CREATE DATABASE "${database}" ENCODING 'UTF8' TEMPLATE template0`);
    console.log(`Đã tạo database ${database} với mã hóa UTF-8.`);
  }
} catch (error) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : 'CONFIG_OR_CONNECTION_ERROR';
  console.error(`Không thể chuẩn bị database (${code}). Kiểm tra DATABASE_URL trong apps/api/.env và quyền CREATEDB. Không có dữ liệu nào bị xóa.`);
  process.exitCode = 1;
} finally {
  await client?.end();
}
