// Chỉ ghi trên bản sao PostgreSQL, vì phiên bản đã phát hành phải được giữ nguyên.
import 'dotenv/config';
import pg from 'pg';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const base = 'http://localhost:3101/api/';
const path = 'bang-dieu-khien/dinh-duong/nguyen-lieu';
const kitchenPath = 'bang-dieu-khien/nha-bep/nguyen-lieu';
const headers = { Origin: 'http://localhost:3000', 'Content-Type': 'application/json', 'X-NutriNest-Request': '1' };
const tag = randomUUID().slice(0, 8);
async function login(identifier) {
  const res = await fetch(base+'auth/login', { method: 'POST', headers,
    body: JSON.stringify({ identifier, password: process.env.SEED_DEMO_PASSWORD }) });
  assert.equal(res.status, 200);
  const cookie = res.headers.get('set-cookie').split(';')[0];
  const hash = createHash('sha256').update(cookie.split('=')[1]).digest('hex');
  assert.equal((await db.query('SELECT 1 FROM user_sessions WHERE token_hash=$1', [hash])).rowCount, 1);
  return cookie;
}
async function call(route, cookie, body, expected = 200) {
  const res = await fetch(base+route, { method: body ? 'POST' : 'GET', headers: { ...headers, Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined });
  assert.equal(res.status, expected, route+' trả '+res.status+' thay vì '+expected);
  return res.json();
}
async function run() {
  assert.match(new URL(process.env.DATABASE_URL).pathname, /^\/nutrinest_spec_verify_\d+$/);
  assert.equal(process.env.API_URL, 'http://localhost:3101');
  await db.connect();
  const editor = await login('dinhduong');
  const kitchen = await login('nhanvienbep');
  const list = await call(path, editor);
  const allergen = list.options[0].id;
  const item = { name: 'Rau thử '+tag, category: 'Rau củ '+tag, standardUnit: 'g', edibleRatio: '0,8',
    energyKcal: '', proteinGrams: '0', fatGrams: '1.125', carbGrams: '2', fiberGrams: '3', calciumMg: '4',
    ironMg: '0.01', nutritionSource: 'Nguồn kiểm thử', isActive: true, allergenIds: [allergen] };
  const create = (body, status) => call(path+'/them', editor, body, status);
  await call(path, '', undefined, 401);
  await call(path, kitchen, undefined, 403);
  for (const cookie of [kitchen, await login('quantri'), await login('giaovien'), await login('bangiamhieu'), await login('phuhuynh')]) {
    await call(path+'/them', cookie, item, 403);
    await call(path+'/'+list.rows[0].id, cookie, item, 403);
  }
  console.log('ĐẠT Phân quyền đọc và ghi trên API cho sáu vai trò');
  for (const [key, bad] of Object.entries({ name: ['  '], category: [''], standardUnit: ['', '???'],
    energyKcal: [-1,'0.001'], proteinGrams: [-0.1], fatGrams: [-1], carbGrams: [-1], fiberGrams: [-1],
    calciumMg: [-1], ironMg: [-1, 'NaN', true], edibleRatio: ['-1', '0', '1.0001', '0.00001'], allergenIds: [[randomUUID()]] })) {
    for (const value of bad) assert.equal((await create({ ...item, [key]: value }, 400)).code, 'INGREDIENT_'+key);
  }
  await call(path+'?status=other', editor, undefined, 400);
  console.log('ĐẠT Ràng buộc trường nhập, chất gây dị ứng, sai số và bộ lọc');
  const results = await Promise.all([item, { ...item, name: '  RAU   THỬ '+tag+' ' }].map(body =>
    fetch(base+path+'/them', { method: 'POST', headers: { ...headers, Cookie: editor }, body: JSON.stringify(body) })));
  assert.deepEqual(results.map(r=>r.status).sort(), [200,409]);
  const { id, versionNo } = await results.find(r=>r.ok).json();
  const filter = '?'+new URLSearchParams({ q: tag, category: item.category, status: 'active' });
  const data = await call(path+filter, editor);
  assert.equal(data.total, 1);
  assert.equal(data.rows[0].values[6], 'Chưa có dữ liệu');
  assert.equal(data.rows[0].fields.proteinGrams, '0');
  assert.equal(data.rows[0].fields.edibleRatio, '0.8');
  assert.deepEqual(data.rows[0].fields.allergenIds, [allergen]);
  const prep = await call(kitchenPath+filter, kitchen);
  assert.equal(prep.rows[0].id, id);
  assert.equal(prep.rows[0].values[5], list.options[0].name);
  assert.equal(prep.readOnly, true);
  assert.doesNotMatch(JSON.stringify(prep), /fields|action|energyKcal|nutritionSource|options|Nguồn kiểm thử/);
  console.log('ĐẠT Tạo đồng thời, kiểm tra trùng tên, lọc, phân biệt 0 và NULL, giới hạn dữ liệu nhà bếp');
  const update = { ...item, name: 'Củ '+tag, versionNo, isActive: false, energyKcal: '45.25', edibleRatio: 1, allergenIds: [] };
  await call(path+'/'+id, editor, { ...update, name: list.rows[0].fields.name }, 409);
  await call(path+'/'+id, editor, update);
  await call(path+'/'+id, editor, update, 409);
  assert.equal((await call(kitchenPath+'?q='+tag, kitchen)).total, 0);
  assert.equal((await call(path+'?q='+tag+'&status=inactive', editor)).total, 1);
  const versions = await db.query(`SELECT v.version_no,v.status,v.energy_kcal::float AS energy,v.allergen_knowledge AS knowledge,
    (SELECT count(*)::int FROM ingredient_version_allergens a WHERE a.ingredient_version_id=v.id) AS links
    FROM ingredient_versions v WHERE ingredient_id=$1 ORDER BY version_no`, [id]);
  assert.deepEqual(versions.rows, [
    { version_no: 1, status: 'RELEASED', energy: null, knowledge: 'DECLARED', links: 1 },
    { version_no: 2, status: 'RELEASED', energy: 45.25, knowledge: 'UNKNOWN', links: 0 },
  ]);
  assert.equal((await db.query('SELECT 1 FROM audit_logs WHERE entity_id=$1',[id])).rowCount, 2);
  assert.equal((await db.query('SELECT 1 FROM ingredient_allergens WHERE ingredient_id=$1',[id])).rowCount, 0);
  console.log('ĐẠT Đọc lại PostgreSQL, giữ phiên bản và dị ứng cũ, ghi nhật ký và chặn sửa bản lỗi thời');
}
run().catch(e => { console.error(e.code === 'ERR_ASSERTION' ? e.message : 'Lỗi kiểm tra '+e.code); process.exitCode=1; })
  .finally(()=>db.end());
