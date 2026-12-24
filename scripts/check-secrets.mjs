import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024, windowsHide: true });
  } catch {
    // Do not propagate child_process errors: they may include staged file contents.
    throw new Error('Không thể đọc Git để quét. Kiểm tra Git và dung lượng dữ liệu; nội dung tệp không được ghi ra log.');
  }
};
const failures = new Set();
const paths = git('ls-files', '-z').split('\0').filter(Boolean);
const secrets = new Set();
const envPath = resolve(root, 'apps/api/.env');
if (existsSync(envPath)) {
  const values = Object.fromEntries(readFileSync(envPath, 'utf8').split(/\r?\n/).filter((line) => /^[A-Z_]+=/.test(line)).map((line) => {
    const index = line.indexOf('=');
    return [line.slice(0, index), line.slice(index + 1).trim().replace(/^(["'])(.*)\1$/, '$2')];
  }));
  if (values.DATABASE_URL) {
    try {
      const url = new URL(values.DATABASE_URL);
      const password = decodeURIComponent(url.password);
      if (password.length >= 6 && !['CHANGE_ME', 'YOUR_PASSWORD'].includes(password)) {
        secrets.add(password);
        secrets.add(url.password);
        secrets.add(values.DATABASE_URL);
      }
    } catch {
      failures.add('DATABASE_URL cục bộ không hợp lệ; cần sửa .env trước khi kết luận kiểm tra.');
    }
  }
  if (values.SEED_DEMO_PASSWORD?.length >= 6) secrets.add(values.SEED_DEMO_PASSWORD);
}

for (const path of paths) {
  if (/(^|\/)\.env(?:\.|$)/.test(path) && !path.endsWith('.example')) failures.add(`Tệp cấu hình nhạy cảm đang được Git theo dõi: ${path}`);
  const filePath = resolve(root, path);
  if (!existsSync(filePath)) continue;
  const content = readFileSync(filePath);
  if ([...secrets].some((secret) => content.includes(Buffer.from(secret)))) failures.add(`Có thông tin đăng nhập cục bộ trong tệp: ${path}`);
}
const staged = git('diff', '--cached', '--no-ext-diff', '--text', '--unified=0');
if ([...secrets].some((secret) => staged.includes(secret))) failures.add('Có thông tin đăng nhập cục bộ trong nội dung đã staging.');
try {
  git('check-ignore', '--quiet', '--', 'apps/api/.env');
} catch {
  failures.add('apps/api/.env chưa được cấu hình bỏ qua trong Git.');
}

if (failures.size) {
  for (const failure of failures) console.error(failure);
  process.exitCode = 1;
} else {
  console.log(`ĐẠT: ${paths.length} tệp theo dõi và nội dung staging không chứa mật khẩu PostgreSQL/mật khẩu mẫu trong .env cục bộ. Tệp .env được Git bỏ qua.`);
}
