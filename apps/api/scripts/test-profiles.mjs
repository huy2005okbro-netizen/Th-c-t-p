import 'dotenv/config';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';

const db=new pg.Client({connectionString:process.env.DATABASE_URL});
const base='http://localhost:3101/api/';
const headers={'Content-Type':'application/json','X-NutriNest-Request':'1',Origin:'http://localhost:3000'};
let current='Kiểm tra môi trường thử',passed=0,admin='',schoolId='';
async function check(name,run) {
  current=name; await run();console.log('ĐẠT',++passed,name);
}
async function request(path,cookie='',data,expected=200) {
  const response=await fetch(base+path,{method:data?'POST':'GET',headers:{...headers,Cookie:cookie},
    body:data?JSON.stringify(data):undefined,redirect:'error'});
  assert.equal(response.status,expected);
  const body=await response.json();
  assert.doesNotMatch(JSON.stringify(body),/passwordHash|tokenHash|scrypt\$/);
  return body;
}
async function login(identifier,password=process.env.SEED_DEMO_PASSWORD) {
  const res=await fetch(base+'auth/login',{method:'POST',headers,body:JSON.stringify({identifier,password}),redirect:'error'});
  assert.equal(res.status,200);
  const cookie=res.headers.get('set-cookie').split(';')[0];
  // Xác minh phiên thực sự nằm trên bản sao trước khi ghi hồ sơ.
  const match=await db.query("SELECT id FROM user_sessions WHERE token_hash=encode(sha256(convert_to($1,'UTF8')),'hex')",[cookie.split('=')[1]]);
  assert.equal(match.rowCount,1);
  return cookie;
}
const post=(path,data,expected)=>request('ho-so/'+path,admin,{schoolId,...data},expected);
const list=kind=>request('ho-so/'+kind,admin);
async function run(){
  assert.match(new URL(process.env.DATABASE_URL).pathname,/^\/nutrinest_spec_verify_\d+$/);
  assert.equal(process.env.API_URL,'http://localhost:3101');
  await db.connect();
  admin=await login('quantri');
  const roomList=await list('lop-hoc');
  schoolId=roomList.schoolId;
  const teacher=await login('giaovien');
  await check('Chưa đăng nhập và năm vai trò còn lại đều bị chặn đọc và ghi hồ sơ',async()=>{
    await request('ho-so/tre-em','',undefined,401);
    for(const user of ['bangiamhieu','dinhduong','nhanvienbep','giaovien','phuhuynh']){
      const cookie=user==='giaovien'?teacher:await login(user);
      for(const k of ['lop-hoc','tre-em','phu-huynh','lien-ket','di-ung']){
        await request('ho-so/'+k,cookie,undefined,403);
        await request('ho-so/'+k+'/them',cookie,{schoolId},403);
      }
    }
  });
  const tag=randomUUID().slice(0,8).toUpperCase();
  const room={code:'LOP-'+tag,name:'Lớp kiểm thử',ageGroup:'NURSERY',capacity:'1',
    teacherIds:roomList.options.teachers[0].id,academicYearId:roomList.options.years[0].id};
  let first,second,kid,parent,session;
  await check('Tạo, sửa, phân công lớp và từ chối mã trùng, giáo viên sai, trường sai',async()=>{
    first=(await post('lop-hoc/them',room)).id;
    await post('lop-hoc/them',room,409);
    await post('lop-hoc/sua',{...room,id:first,name:'Lớp đổi tên'});
    await post('lop-hoc/sua',{...room,id:first,teacherIds:randomUUID()},400);
    await post('lop-hoc/them',{...room,schoolId:randomUUID()},404);
    second=(await post('lop-hoc/them',{...room,teacherIds:'',code:'B-'+tag})).id;
    const rows=(await list('lop-hoc?q='+tag)).rows;
    assert.equal(rows.length,2);assert.ok(rows.some(r=>r.values.includes('Lớp đổi tên')));
  });
  const person={email:tag+'@example.invalid',phone:'0900000000',fullName:'Phụ huynh thử'};
  const password=randomUUID();
  await check('Phụ huynh đăng nhập bằng email, từ chối email trùng và tự gán vai trò',async()=>{
    parent=(await post('phu-huynh/them',{...person,password})).id;
    await post('phu-huynh/them',{...person,password},409);
    await post('phu-huynh/sua',{...person,id:parent,roles:'ADMIN'},400);
    session=await login(person.email,password);
    assert.deepEqual((await request('auth/me',session)).account.roles.map(x=>x.code),['PARENT']);
  });
  const child={code:'TRE-'+tag,fullName:'Trẻ '+tag,dateOfBirth:'2023-08-09',gender:'OTHER',classroomId:first,startsOn:'2026-09-02'};
  const relation={guardianId:parent,relationship:'Người giám hộ',verified:'1'};
  await check('Ngày sinh sai và liên kết chưa xác minh đều hủy toàn bộ giao dịch tạo trẻ',async()=>{
    await post('tre-em/them',{...child,dateOfBirth:'2023-02-29'},400);
    await post('tre-em/them',{...child,dateOfBirth:'2099-02-01'},400);
    await post('tre-em/them',{...child,...relation},400);
    assert.equal((await list('tre-em?q='+tag)).total,0);
  });
  await check('Tạo trẻ kèm phụ huynh đã xác minh, kiểm tra sức chứa và lớp đang có trẻ',async()=>{
    await post('phu-huynh/sua',{...person,id:parent,verified:'1'});
    kid=(await post('tre-em/them',{...child,...relation})).id;
    await post('tre-em/them',{...child,code:'FULL-'+tag},409);
    await post('lop-hoc/ngung',{id:first},409);
    assert.equal((await request('bang-dieu-khien/phu-huynh/con-cua-toi',session)).rows[0].id,kid);
    assert.equal((await list('tre-em?classroomId='+first+'&status=active')).total,1);
  });
  await check('Sửa, thu hồi và xác minh lại liên kết, quyền đọc thay đổi ngay trong phiên',async()=>{
    const data={...relation,childId:kid};
    await post('lien-ket/sua',{...data,relationship:'Mẹ'});
    await post('lien-ket/ngung',{guardianId:parent,childId:kid});
    await request('bang-dieu-khien/phu-huynh/con-cua-toi?childId='+kid,session,undefined,404);
    await post('lien-ket/sua',data);
    await request('bang-dieu-khien/phu-huynh/con-cua-toi?childId='+kid,session);
  });
  await check('Dị ứng yêu cầu xác nhận, không trùng, lưu lịch sử khi sửa và gỡ',async()=>{
    const allergenId=(await list('di-ung')).options.allergens[0].id;
    const data={childId:kid,allergenId,source:'Nguồn kiểm thử',severity:'MILD',confirmed:'1',notes:'Ghi chú thử'};
    await post('di-ung/them',{...data,confirmed:''},400);
    await post('di-ung/them',data);
    await post('di-ung/them',data,409);
    await post('di-ung/sua',{...data,severity:'SEVERE'});
    assert.equal((await list('di-ung?childId='+kid)).rows[0].fields.severity,'SEVERE');
    await post('di-ung/ngung',{childId:kid,allergenId},400);
    await post('di-ung/ngung',{childId:kid,allergenId,reason:'Kiểm thử'});
    assert.equal((await list('di-ung?childId='+kid)).total,0);
    assert.equal((await list('tre-em?childId='+kid)).rows[0].details['Lịch sử dị ứng'].length,2);
  });
  await check('Chuyển lớp giữ lịch sử, giáo viên cũ không còn đọc được trẻ',async()=>{
    const path='bang-dieu-khien/giao-vien/diem-danh?childId='+kid;
    await request(path,teacher);
    await post('tre-em/sua',{...child,id:kid,fullName:'Hồ sơ vừa sửa',classroomId:second,startsOn:roomList.today});
    await request(path,teacher,undefined,404);
    const row=(await list('tre-em?childId='+kid)).rows[0];
    assert.equal(row.details['Lịch sử lớp'].length,2);assert.equal(row.fields.fullName,'Hồ sơ vừa sửa');
  });
  await check('Ngừng, khôi phục và từ chối nhập học vào lớp ngừng',async()=>{
    await post('lop-hoc/ngung',{id:first});
    await post('tre-em/them',{...child,code:'STOP-'+tag},400);
    await post('lop-hoc/khoi-phuc',{id:first});
    await post('tre-em/ngung',{id:kid});
    assert.equal((await request('bang-dieu-khien/phu-huynh/con-cua-toi',session)).total,0);
    await post('tre-em/khoi-phuc',{id:kid});
    await post('phu-huynh/ngung',{id:parent});
    await request('auth/me',session,undefined,401);
    await post('phu-huynh/khoi-phuc',{id:parent});
    assert.equal((await request('bang-dieu-khien/phu-huynh/con-cua-toi',await login(person.email,password))).total,0);
  });
  console.log(passed+'/'+passed+' nhóm hồ sơ đạt trên bản sao.');
}
run().catch(e=>{console.error('KHÔNG ĐẠT',current,e.code,typeof e.actual==='number'?e.actual:'');process.exitCode=1;}).finally(()=>db.end());
