// Chỉ dùng trên bản sao riêng. Lịch sử duyệt và chỉnh sửa là dữ liệu chỉ được bổ sung.
import 'dotenv/config';
import pg from 'pg';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const api = process.env.API_URL;
const cookies = new Map();
const headers = { Origin: 'http://localhost:3000', 'Content-Type':'application/json', 'X-NutriNest-Request':'1' };
let current = 'Khởi tạo', passed = 0;
async function check(name, run) {
  current = name;
  await run();
  console.log('ĐẠT', ++passed, name);
}
async function one(sql, args) {
  const { rows } = await db.query(sql, args);
  assert.ok(rows[0]);
  return rows[0];
}
const review = 'ban-giam-hieu/duyet-thuc-don';
const attendance = 'giao-vien/diem-danh';
const consumption = 'giao-vien/tinh-trang-an';
async function post(user, path, id, value, revision = 1, reason = 'Kiểm tra phân quyền') {
  const response = await fetch(api+'/api/bang-dieu-khien/'+path+'/'+id, {
    method:'POST', redirect:'error', headers:{...headers, Cookie:cookies.get(user) ?? ''},
    body: JSON.stringify({value,revision,reason}),
  });
  return response.status;
}
async function run() {
  assert.match(new URL(process.env.DATABASE_URL).pathname, /^\/nutrinest_spec_verify_\d+$/);
  assert.equal(api, 'http://localhost:3101');
  await db.connect();
  const users = ['quantri','bangiamhieu','dinhduong','nhanvienbep','giaovien','phuhuynh'];
  for (const identifier of users) {
    const res = await fetch(api+'/api/auth/login', {method:'POST',headers,redirect:'error',
      body: JSON.stringify({identifier,password:process.env.SEED_DEMO_PASSWORD})});
    assert.equal(res.status,200);
    cookies.set(identifier,res.headers.get('set-cookie').split(';')[0]);
  }
  const {school_id:school, id:author} = await one("SELECT id,school_id FROM users WHERE username='dinhduong'");
  const principal = (await one("SELECT id FROM users WHERE username='bangiamhieu'")).id;
  const teacher = (await one("SELECT id FROM users WHERE username='giaovien'")).id;
  const {id:menu,service_day} = await one("SELECT id,service_date::text AS service_day FROM menus WHERE school_id=$1 LIMIT 1",[school]);
  const dish = await one("SELECT v.id FROM dish_versions v JOIN dishes d ON d.id=v.dish_id WHERE d.code='DEMO-CHAO' AND v.version_no=2 AND v.school_id=$1",[school]);
  const assigned = await one(`SELECT e.child_id,e.classroom_id FROM enrollments e JOIN classroom_teachers t USING(classroom_id)
    WHERE t.teacher_id=$1 AND e.starts_on<=$2 AND (e.ends_on IS NULL OR e.ends_on>=CURRENT_DATE) LIMIT 1`,[teacher,service_day]);
  const other = await one('SELECT id FROM classrooms c WHERE school_id=$1 AND NOT EXISTS (SELECT 1 FROM classroom_teachers t WHERE t.classroom_id=c.id AND teacher_id=$2)',[school,teacher]);
  async function pending(creator=author) {
    const id=randomUUID(), meal=randomUUID();
    await db.query(`INSERT INTO menu_versions(id,school_id,created_by_id,menu_id,version_no,needs_review)
      SELECT $1,$2,$3,$4,MAX(version_no)+1,false FROM menu_versions WHERE menu_id=$4`,[id,school,creator,menu]);
    await db.query("INSERT INTO menu_version_meals(id,school_id,menu_version_id,meal_type) VALUES($1,$2,$3,'DINNER')",[meal,school,id]);
    await db.query('INSERT INTO menu_version_dishes(id,school_id,menu_version_meal_id,dish_version_id) VALUES($1,$2,$3,$4)',[randomUUID(),school,meal,dish.id]);
    await db.query("UPDATE menu_versions SET status='PENDING_APPROVAL',revision=revision+1 WHERE id=$1",[id]);
    return {id,meal};
  }
  await check('Ba API ghi từ chối phiên trống và 15 tổ hợp sai vai trò, kể cả quản trị viên',async()=>{
    for(const [path,allowed] of [[review,'bangiamhieu'],[attendance,'giaovien'],[consumption,'giaovien']]){
      assert.equal(await post('',path,randomUUID(),'APPROVE'),401);
      for(const user of users)if(user!==allowed)assert.equal(await post(user,path,randomUUID(),'APPROVE'),403);
    }
  });
  current='Tạo bản chờ duyệt trên bản sao';
  const first=await pending();
  await check('Trả lại buộc có lý do và lưu lịch sử đúng người',async()=>{
    assert.equal(await post('bangiamhieu',review,first.id,'RETURN',2,'   '),400);
    assert.equal(await post('bangiamhieu',review,first.id,'RETURN',2),200);
    const result=await one('SELECT v.status,v.return_reason,a.created_by_id,a.reason FROM menu_versions v JOIN menu_approvals a ON a.menu_version_id=v.id WHERE v.id=$1',[first.id]);
    assert.equal(result.status,'NEEDS_CHANGES'); assert.equal(result.created_by_id,principal);assert.equal(result.reason,result.return_reason);
    assert.equal(await post('bangiamhieu',review,first.id,'APPROVE',3),409);
  });
  await check('Người lập không tự duyệt',async()=>{
    const self=await pending(principal);
    assert.equal(await post('bangiamhieu',review,self.id,'APPROVE',2),403);
  });
  await check('Suất riêng chờ xử lý chặn duyệt',async()=>{
    const warning=await pending();
    await db.query("INSERT INTO special_meal_assignments(id,school_id,created_by_id,child_id,menu_version_meal_id,reason) VALUES($1,$2,$3,$4,$5,'Kiểm thử')",[randomUUID(),school,author,assigned.child_id,warning.meal]);
    assert.equal(await post('bangiamhieu',review,warning.id,'APPROVE',2),409);
  });
  const approved=await pending();
  await check('Hai lần duyệt đồng thời chỉ thành công một lần, không tự công bố',async()=>{
    const results=await Promise.all([1,2].map(()=>post('bangiamhieu',review,approved.id,'APPROVE',2)));
    assert.deepEqual(results.sort(),[200,409]);
    const v=await one('SELECT status,approved_at,approved_by_id,published_at FROM menu_versions WHERE id=$1',[approved.id]);
    assert.equal(v.status,'APPROVED'); assert.equal(v.approved_by_id,principal); assert.ok(v.approved_at); assert.equal(v.published_at,null);
    assert.equal((await one('SELECT COUNT(*)::int n FROM menu_approvals WHERE menu_version_id=$1',[approved.id])).n,1);
  });
  const record=randomUUID(), eating=randomUUID();
  await check('Giáo viên sửa điểm danh trước chốt và không thể ghi đè phiên bản cũ',async()=>{
    await db.query(`INSERT INTO meal_attendance(id,school_id,created_by_id,child_id,classroom_id,service_date,meal_type,status)
      VALUES($1,$2,$3,$4,$5,$6,'DINNER','ABSENT')`,[record,school,teacher,assigned.child_id,assigned.classroom_id,service_day]);
    assert.equal(await post('giaovien',attendance,record,'PRESENT'),200);
    assert.equal(await post('giaovien',attendance,record,'EXCUSED'),409);
    assert.equal((await one('SELECT previous_status FROM attendance_revisions WHERE meal_attendance_id=$1 AND created_by_id=$2',[record,teacher])).previous_status,'ABSENT');
  });
  await check('Sửa mức ăn, giữ riêng tư và chặn sửa điểm danh đã có kết quả ăn',async()=>{
    await db.query(`INSERT INTO meal_consumption(id,school_id,created_by_id,child_id,menu_version_meal_id,meal_attendance_id)
      VALUES($1,$2,$3,$4,$5,$6)`,[eating,school,teacher,assigned.child_id,approved.meal,record]);
    assert.equal(await post('giaovien',consumption,eating,'PARTIAL'),200);
    assert.equal(await post('giaovien',attendance,record,'ABSENT',2),409);
    assert.equal((await one('SELECT shared_with_parent FROM meal_consumption WHERE id=$1',[eating])).shared_with_parent,false);
    assert.equal((await one('SELECT status FROM meal_consumption_revisions WHERE meal_consumption_id=$1 AND created_by_id=$2',[eating,teacher])).status,'PARTIAL');
  });
  await check('Đổi lớp của bản ghi thử sang lớp ngoài phân công chặn cả hai API sửa',async()=>{
    await db.query('UPDATE meal_attendance SET classroom_id=$2,revision=revision+1 WHERE id=$1',[record,other.id]);
    assert.equal(await post('giaovien',attendance,record,'ABSENT',3),404);
    assert.equal(await post('giaovien',consumption,eating,'FINISHED',2),404);
    assert.equal((await one('SELECT COUNT(*)::int n FROM audit_logs WHERE entity_id IN ($1,$2,$3,$4)',[record,eating,approved.id,first.id])).n,4);
  });
  console.log(passed+'/'+passed+' nhóm kiểm tra quyền ghi đạt trên bản sao.');
}
run().catch(error=>{
  console.error('KHÔNG ĐẠT',current,error.code,typeof error.actual==='number'||Array.isArray(error.actual)?error.actual:'');
  process.exitCode=1;
}).finally(()=>db.end());
