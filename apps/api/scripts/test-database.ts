import 'dotenv/config';
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { HealthController } from '../src/health/health.controller';
import { PrismaService } from '../src/database/prisma.service';

const localRequire = createRequire(__filename);
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Thiếu DATABASE_URL trong apps/api/.env.');
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5000 }), log: [] });
let passed = 0;
let currentCheck = 'Kết nối database';

async function check(name: string, run: () => unknown | Promise<unknown>) {
  currentCheck = name;
  await run();
  passed++;
  console.log(`ĐẠT ${passed}. ${name}`);
}

async function rollbackCheck(name: string, run: () => Promise<unknown>) {
  await check(name, async () => {
    await client.query('BEGIN');
    try { await run(); } finally { await client.query('ROLLBACK'); }
  });
}

const expectDatabaseError = (run: () => Promise<unknown>, code: string) => assert.rejects(run, (error: unknown) => {
  return !!error && typeof error === 'object' && 'code' in error && error.code === code;
}, `Cần PostgreSQL từ chối thao tác với mã ${code}.`);

async function counts() {
  const tables = (await client.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename <> '_prisma_migrations' ORDER BY tablename")).rows;
  const result: Record<string, number> = {};
  for (const { tablename } of tables) {
    assert.match(tablename, /^[a-z_]+$/);
    result[tablename] = Number((await client.query(`SELECT COUNT(*) AS count FROM "${tablename}"`)).rows[0].count);
  }
  return result;
}

async function main() {
  await client.connect();
  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  const expectedTables = [...schema.matchAll(/@@map\("([^\"]+)"\)/g)].map((match) => match[1]).sort();
  const school = await prisma.school.findUniqueOrThrow({ where: { code: 'NN-DEMO' } });
  const child = await prisma.child.findUniqueOrThrow({ where: { schoolId_code: { schoolId: school.id, code: 'DEMO-TRE-1' } } });
  const otherChild = await prisma.child.findUniqueOrThrow({ where: { schoolId_code: { schoolId: school.id, code: 'DEMO-TRE-2' } } });
  const menu = await prisma.menu.findFirstOrThrow({ where: { schoolId: school.id }, include: { meals: { include: { dishes: { include: { dish: { include: { ingredients: true } } } } } } } });
  const sampleUser = await prisma.user.findUniqueOrThrow({ where: { email: 'giaovien@nutrinest.test' } });
  const parent = await prisma.user.findUniqueOrThrow({ where: { email: 'phuhuynh@nutrinest.test' } });
  const ingredient = await prisma.ingredient.findUniqueOrThrow({ where: { code: 'DEMO-RICE' } });
  const receiptItem = await prisma.stockReceiptItem.findFirstOrThrow({ where: { schoolId: school.id } });
  const issueItem = await prisma.stockIssueItem.findFirstOrThrow({ where: { receiptItemId: receiptItem.id } });

  await check('PostgreSQL có đầy đủ bảng theo schema và dữ liệu mẫu', async () => {
    const data = await counts();
    assert.ok(expectedTables.length >= 68);
    assert.deepEqual(Object.keys(data).sort(), expectedTables);
    // Bảng lưu hồ sơ cũ chỉ phát sinh khi có người chỉnh sửa hoặc gỡ dị ứng.
    assert.ok(Object.entries(data).every(([name,value]) => name==='allergy_revisions' ? value>=0 : value>0));
    console.log(`Tổng số bản ghi nghiệp vụ: ${Object.values(data).reduce((sum, count) => sum + count, 0)}`);
    console.log(`Số bản ghi: ${JSON.stringify(data)}`);
  });

  await check('Khóa chính và khóa ngoại PostgreSQL khớp toàn bộ schema', async () => {
    const constraints = (await client.query<{ contype: string; count: string }>("SELECT contype, count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace JOIN pg_class t ON t.oid=c.conrelid WHERE n.nspname='public' AND t.relname <> '_prisma_migrations' GROUP BY contype")).rows;
    assert.equal(Number(constraints.find((item) => item.contype === 'p')?.count), expectedTables.length);
    assert.equal(Number(constraints.find((item) => item.contype === 'f')?.count), [...schema.matchAll(/@relation\([^\n]*fields:/g)].length);
    assert.ok(Number(constraints.find((item) => item.contype === 'c')?.count) >= 15);
  });

  await check('Checksum mọi migration đã áp dụng khớp với tệp SQL trên máy', async () => {
    const migrations = (await client.query<{ migration_name: string; checksum: string }>('SELECT migration_name, checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name')).rows;
    assert.equal(migrations.length, readdirSync('prisma/migrations', { withFileTypes: true }).filter((entry) => entry.isDirectory()).length);
    for (const migration of migrations) {
      assert.match(migration.migration_name, /^[0-9a-z_]+$/);
      const sql = readFileSync(`prisma/migrations/${migration.migration_name}/migration.sql`);
      assert.ok(!sql.includes(Buffer.from('\r\n')), 'Migration phải dùng LF để ổn định trên Windows và Git.');
      assert.equal(createHash('sha256').update(sql).digest('hex'), migration.checksum);
    }
  });

  await check('Sáu vai trò được gán cho sáu tài khoản mẫu; mật khẩu được băm và salt riêng', async () => {
    assert.equal(await prisma.role.count(), 6);
    const users = await prisma.user.findMany({ where: { email: { endsWith: '@nutrinest.test' } }, include: { roles: true } });
    assert.equal(users.length, 6);
    assert.equal(new Set(users.flatMap((user) => user.roles.map((role) => role.roleCode))).size, 6);
    assert.equal(new Set(users.map((user) => user.passwordHash)).size, 6);
    for (const user of users) {
      const [scheme, salt, hash] = user.passwordHash.split('$');
      assert.equal(scheme, 'scrypt');
      assert.equal(salt.length, 32);
      assert.equal(hash.length, 128);
      assert.ok(timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(process.env.SEED_DEMO_PASSWORD!, salt, 64)));
    }
  });

  await check('Prisma đọc xuyên quan hệ thực đơn → bữa → món → công thức', () => {
    assert.equal(menu.meals.length, 3);
    assert.ok(menu.meals.every((meal) => meal.dishes.length > 0 && meal.dishes.every((dish) => dish.dish.ingredients.length > 0)));
  });

  await rollbackCheck('UNIQUE từ chối email trùng kể cả khác hoa/thường', () => expectDatabaseError(() => client.query('UPDATE users SET email=$1 WHERE id=$2', [sampleUser.email.toUpperCase(), parent.id]), '23505'));
  await rollbackCheck('FOREIGN KEY từ chối trẻ không tồn tại', () => expectDatabaseError(() => client.query('INSERT INTO child_allergens(child_id, allergen_id, severity) VALUES ($1,$2,$3)', [randomUUID(), (menu.id), 'MILD']), '23503'));
  await rollbackCheck('Khóa ngoại ghép từ chối phân lớp giữa hai trường', async () => {
    const schoolId = randomUUID(), yearId = randomUUID(), classId = randomUUID();
    await client.query('INSERT INTO schools(id,code,name,updated_at) VALUES ($1,$2,$3,NOW())', [schoolId, `TEST-${schoolId.slice(0, 8)}`, 'Trường chỉ tồn tại trong giao dịch kiểm thử']);
    await client.query('INSERT INTO academic_years(id,school_id,name,starts_on,ends_on) VALUES ($1,$2,$3,$4,$5)', [yearId, schoolId, 'TEST', '2030-01-01', '2030-12-31']);
    await client.query('INSERT INTO classrooms(id,school_id,academic_year_id,code,name,age_group) VALUES ($1,$2,$3,$4,$5,$6)', [classId, schoolId, yearId, 'TEST', 'Lớp kiểm thử', 'KINDERGARTEN_4_5']);
    await expectDatabaseError(() => client.query('INSERT INTO enrollments(id,school_id,child_id,classroom_id,starts_on,ends_on) VALUES ($1,$2,$3,$4,$5,$6)', [randomUUID(), school.id, child.id, classId, '2030-01-01', '2030-12-31']), '23503');
  });
  await rollbackCheck('Chỉ một phân lớp chưa kết thúc cho mỗi trẻ', async () => {
    const enrollment = await prisma.enrollment.findFirstOrThrow({ where: { childId: child.id } });
    await expectDatabaseError(() => client.query('INSERT INTO enrollments(id,school_id,child_id,classroom_id,starts_on) VALUES ($1,$2,$3,$4,$5)', [randomUUID(), school.id, child.id, enrollment.classroomId, '2026-10-01']), '23505');
  });
  await rollbackCheck('CHECK từ chối dinh dưỡng âm', () => expectDatabaseError(() => client.query('UPDATE ingredients SET energy_kcal=-1 WHERE id=$1', [ingredient.id]), '23514'));
  await rollbackCheck('CHECK từ chối lượng ăn vượt 100%', () => expectDatabaseError(() => client.query('UPDATE meal_records SET consumed_percent=101 WHERE child_id=$1', [child.id]), '23514'));
  await rollbackCheck('CHECK từ chối thực đơn duyệt thiếu người duyệt', () => expectDatabaseError(() => client.query('UPDATE menus SET approved_by_id=NULL WHERE id=$1', [menu.id]), '23514'));
  await rollbackCheck('CHECK từ chối đánh giá ngoài khoảng 1–5', () => expectDatabaseError(() => client.query('UPDATE feedback SET rating=6 WHERE child_id=$1', [child.id]), '23514'));
  await rollbackCheck('Khóa ngoại từ chối phản hồi của người chưa được liên kết với trẻ', () => expectDatabaseError(() => client.query('INSERT INTO feedback(id,school_id,guardian_id,child_id,menu_id,rating) VALUES ($1,$2,$3,$4,$5,5)', [randomUUID(), school.id, sampleUser.id, otherChild.id, menu.id]), '23503'));
  await rollbackCheck('Khóa ngoại từ chối gán thực đơn sang nhóm tuổi khác', () => expectDatabaseError(() => client.query("UPDATE menu_classrooms SET age_group='NURSERY' WHERE menu_id=$1", [menu.id]), '23503'));
  await rollbackCheck('Khóa ngoại bảo đảm lô xuất cùng nguyên liệu với lô nhập', async () => {
    const otherIngredient = await prisma.ingredient.findFirstOrThrow({ where: { id: { not: issueItem.ingredientId } } });
    const draftId = randomUUID();
    await client.query('INSERT INTO stock_issues(id,school_id,code,issued_by_id,issued_at) VALUES($1,$2,$3,$4,NOW())', [draftId,school.id,`TEST-${draftId.slice(0,8)}`,sampleUser.id]);
    await expectDatabaseError(() => client.query('INSERT INTO stock_issue_items(id,stock_issue_id,school_id,ingredient_id,receipt_item_id,quantity_grams) VALUES($1,$2,$3,$4,$5,1)', [randomUUID(),draftId,school.id,otherIngredient.id,issueItem.receiptItemId]), '23503');
  });
  await rollbackCheck('Không sửa trực tiếp dòng xuất đã xác nhận', () => expectDatabaseError(() => client.query('UPDATE stock_issue_items SET quantity_grams=999999 WHERE id=$1', [issueItem.id]), '23514'));
  await rollbackCheck('Không sửa trực tiếp lô nhập đã xác nhận', () => expectDatabaseError(() => client.query('UPDATE stock_receipt_items SET quantity_grams=1 WHERE id=$1', [receiptItem.id]), '23514'));
  await rollbackCheck('RESTRICT bảo vệ trẻ đã có dữ liệu liên quan', () => expectDatabaseError(() => client.query('DELETE FROM children WHERE id=$1', [child.id]), '23503'));

  await rollbackCheck('Lịch sử dị ứng chỉ được bổ sung, không xóa', async () => {
    const id = randomUUID();
    await client.query(`INSERT INTO allergy_revisions(id,child_id,allergen_id,actor_id,action,severity)
      SELECT $1,$2,id,$3,'UPDATE','MODERATE' FROM allergens LIMIT 1`, [id,child.id,sampleUser.id]);
    await expectDatabaseError(() => client.query('DELETE FROM allergy_revisions WHERE id=$1',[id]), '23514');
  });

  await check('Health trả 503 và không lộ thông tin khi database lỗi', async () => {
    const controller = new HealthController({ checkConnection: async () => { throw new Error('Lỗi kết nối giả lập'); } } as unknown as PrismaService);
    await assert.rejects(() => controller.getDatabaseHealth(), (error: unknown) => {
      if (!error || typeof error !== 'object' || !('getStatus' in error)) return false;
      const response = error as { getStatus(): number; getResponse(): { status: string; database: { status: string } } };
      assert.equal(response.getStatus(), 503);
      assert.equal(response.getResponse().database.status, 'down');
      return true;
    });
  });

  await check('Seed chạy lại không tăng số bản ghi hoặc đổi dữ liệu tài khoản', async () => {
    const before = await counts();
    const usersBefore = await prisma.user.findMany({ orderBy: { id: 'asc' } });
    execFileSync(process.execPath, [localRequire.resolve('tsx/cli'), 'prisma/seed.ts'], { stdio: 'pipe', timeout: 90000 });
    assert.deepEqual(await counts(), before);
    assert.deepEqual(await prisma.user.findMany({ orderBy: { id: 'asc' } }), usersBefore);
  });
  console.log(`\n${passed}/${passed} nhóm kiểm thử database thành công. Các phép thử ràng buộc đã ROLLBACK.`);
}

main().catch(() => {
  console.error(`KHÔNG ĐẠT: ${currentCheck}. Không hiển thị chuỗi kết nối hoặc thông tin đăng nhập.`);
  process.exitCode = 1;
}).finally(async () => {
  await client.end();
  await prisma.$disconnect();
});
