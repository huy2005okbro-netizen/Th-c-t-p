import 'dotenv/config';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { AREAS } from '../src/dashboard/dashboard.config';

const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:5000}),log:[]});
const api=process.env.API_URL??'http://localhost:3001';
const password=process.env.SEED_DEMO_PASSWORD;
const cookies=new Map<string,string>(); const sessionHashes=new Set<string>();
const childId=randomUUID(); const userId=randomUUID();
let childCreated=false; let userCreated=false; let passed=0; let current='Chuẩn bị';
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
async function check(name:string,run:()=>Promise<unknown>) { current=name; await run(); passed++; console.log(`ĐẠT ${passed}. ${name}`); }
async function login(identifier:string) {
  const response=await fetch(`${api}/api/auth/login`,{method:'POST',headers:{'Content-Type':'application/json','X-NutriNest-Request':'1',Origin:'http://localhost:3000'},body:JSON.stringify({identifier,password}),signal:AbortSignal.timeout(10000)});
  assert.equal(response.status,200); const cookie=response.headers.get('set-cookie')!.split(';')[0]; sessionHashes.add(hash(cookie.split('=')[1])); return cookie;
}
const get=(path:string,cookie?:string)=>fetch(`${api}/api/bang-dieu-khien/${path}`,{headers:cookie?{Cookie:cookie}:{},signal:AbortSignal.timeout(10000)});
async function main() {
  assert.ok(password);
  const names=['quantri','bangiamhieu','dinhduong','nhanvienbep','giaovien','phuhuynh'];
  const areas=Object.keys(AREAS) as (keyof typeof AREAS)[];
  await check('Sáu vai trò đăng nhập bằng dữ liệu mẫu hiện có',async()=>{for(let i=0;i<areas.length;i++)cookies.set(areas[i],await login(names[i]));});
  await check('Chưa đăng nhập bị chặn ở cả tổng quan và danh mục',async()=>{assert.equal((await get('giao-vien')).status,401);assert.equal((await get('quan-tri/tre-em')).status,401);});
  await check('Đủ sáu tổng quan và 30 danh mục trả dữ liệu thực, có phân trang và không cache',async()=>{
    let sections=0;
    for(const area of areas){
      const home=await get(area,cookies.get(area));assert.equal(home.status,200);const overview=await home.json();assert.ok(overview.metrics.every((item:{value:number})=>Number.isInteger(item.value)&&item.value>=0));
      assert.deepEqual(overview.modules.map((item:{slug:string})=>item.slug),Object.keys(AREAS[area].sections));
      for(const section of Object.keys(AREAS[area].sections)){
        const response=await get(`${area}/${section}`,cookies.get(area));assert.equal(response.status,200,`${area}/${section}`);assert.equal(response.headers.get('cache-control'),'no-store');
        const data=await response.json();
        const editable=(area==='dinh-duong'&&section==='nguyen-lieu')||section==='duyet-thuc-don'||(area==='giao-vien'&&['diem-danh','tinh-trang-an'].includes(section));
        assert.equal(data.readOnly,!editable);assert.ok(Array.isArray(data.rows));
        assert.ok(data.rows.every((row:{values:string[];action?:unknown})=>row.values.length===data.columns.length&&Boolean(row.action)===editable));
        if(section==='thuc-don-da-duyet'){
          const user=await db.user.findUniqueOrThrow({where:{username:'nhanvienbep'}});
          assert.equal(data.total,await db.menuVersion.count({where:{schoolId:user.schoolId!,status:{in:['APPROVED','PUBLISHED']},needsReview:false,approvedAt:{not:null},approvedById:{not:null}}}));
          assert.ok(data.rows.every((row:{values:string[]})=>['Đã duyệt','Đã công bố'].includes(row.values[3])&&row.values[4]==='Không'));
        }
        assert.ok(!/passwordHash|tokenHash|medicalNotes|sessionId/.test(JSON.stringify(data)));sections++;
      }
    }
    assert.equal(sections,30);
  });
  await check('30 cặp truy cập chéo vai trò đều bị từ chối tại Backend',async()=>{for(const source of areas)for(const target of areas)if(source!==target)assert.equal((await get(target,cookies.get(source))).status,403);});
  await check('150 lần gọi trực tiếp danh mục ngoài quyền đều trả 403',async()=>{
    for(const source of areas)for(const target of areas)if(source!==target){
      for(const section of Object.keys(AREAS[target].sections))assert.equal((await get(`${target}/${section}`,cookies.get(source))).status,403);
    }
  });
  const teacher=await db.user.findUniqueOrThrow({where:{email:'giaovien@nutrinest.test'}});
  const parent=await db.user.findUniqueOrThrow({where:{email:'phuhuynh@nutrinest.test'}});
  const assigned=await db.classroomTeacher.findFirstOrThrow({where:{teacherId:teacher.id}});
  const other=await db.classroom.findFirstOrThrow({where:{schoolId:teacher.schoolId!,id:{not:assigned.classroomId}}});
  await check('Giáo viên chỉ thấy lớp phân công; đổi mã lớp không mở được lớp khác',async()=>{
    const body=await(await get('giao-vien/lop-cua-toi',cookies.get('giao-vien'))).json();assert.ok(body.rows.some((row:{id:string})=>row.id===assigned.classroomId));assert.ok(body.rows.every((row:{id:string})=>row.id!==other.id));
    assert.equal((await get(`giao-vien/lop-cua-toi?classroomId=${other.id}`,cookies.get('giao-vien'))).status,404);
    assert.equal((await get(`giao-vien/diem-danh?classroomId=${other.id}`,cookies.get('giao-vien'))).status,404);
  });
  await db.child.create({data:{id:childId,schoolId:teacher.schoolId!,code:`SCOPE-${childId.slice(0,8)}`,fullName:'Trẻ thử phạm vi tạm thời',dateOfBirth:new Date('2022-01-01'),gender:'OTHER'}}); childCreated=true;
  await db.enrollment.create({data:{childId,schoolId:teacher.schoolId!,classroomId:other.id,startsOn:new Date('2026-09-01')}});
  await check('Đổi mã trẻ ngoài phạm vi bị chặn ở điểm danh, báo nghỉ và tình trạng ăn',async()=>{
    for(const area of ['giao-vien','phu-huynh'])for(const section of area==='giao-vien'?['diem-danh','bao-nghi','tinh-trang-an','chot-suat']:['con-cua-toi','bao-nghi','tinh-trang-an'])assert.equal((await get(`${area}/${section}?childId=${childId}`,cookies.get(area))).status,404);
  });
  await db.guardianChild.create({data:{guardianId:parent.id,childId,schoolId:parent.schoolId!,relationship:'Liên kết kiểm thử tạm thời'}});
  await check('Phụ huynh chưa xác minh liên kết không xem được trẻ',async()=>{assert.equal((await get(`phu-huynh/con-cua-toi?childId=${childId}`,cookies.get('phu-huynh'))).status,404);});
  await check('Liên kết được xác minh cho phép xem đúng trẻ và chỉ đúng tài khoản',async()=>{
    await db.guardianChild.update({where:{guardianId_childId:{guardianId:parent.id,childId}},data:{verifiedAt:new Date(),verifiedById:(await db.user.findUniqueOrThrow({where:{email:'quantri@nutrinest.test'}})).id}});
    const response=await get(`phu-huynh/con-cua-toi?childId=${childId}`,cookies.get('phu-huynh'));assert.equal(response.status,200);assert.equal((await response.json()).rows[0].id,childId);
    assert.equal((await get(`giao-vien/diem-danh?childId=${childId}`,cookies.get('giao-vien'))).status,404);
  });
  await check('Phụ huynh không thấy bản thực đơn chưa công bố hoặc tình trạng ăn chưa chia sẻ',async()=>{
    const menus=await(await get('phu-huynh/thuc-don',cookies.get('phu-huynh'))).json();assert.ok(menus.rows.every((row:{values:string[]})=>row.values[3]==='Đã công bố'&&row.values[4]==='Không'));
    const meals=await(await get('phu-huynh/tinh-trang-an',cookies.get('phu-huynh'))).json();assert.ok(meals.rows.every((row:{values:string[]})=>row.values[4]==='Có'));
    const recipientCount=await db.notificationRecipient.count({where:{userId:parent.id,schoolId:parent.schoolId!}});assert.equal((await(await get('phu-huynh/thong-bao',cookies.get('phu-huynh'))).json()).total,recipientCount);
  });
  await check('Bộ lọc sai, mã không hợp lệ và trường cố ghi đè phạm vi bị từ chối',async()=>{
    for(const query of ['page=0','page=1.5','page=100001','childId=abc','schoolId=abc','teacherId=abc','q='+encodeURIComponent('x'.repeat(101))])assert.equal((await get(`giao-vien/diem-danh?${query}`,cookies.get('giao-vien'))).status,400);
    assert.equal((await get(`dinh-duong/mon-an?childId=${childId}`,cookies.get('dinh-duong'))).status,400);
    assert.equal((await get(`phu-huynh/thong-bao?childId=${childId}`,cookies.get('phu-huynh'))).status,400);
    assert.equal((await get('giao-vien/khong-co',cookies.get('giao-vien'))).status,404);
  });
  await check('Phân trang, từ khóa không khớp và danh mục tài khoản không lộ hash',async()=>{
    const empty=await(await get('dinh-duong/nguyen-lieu?q=khongkhop-'+childId,cookies.get('dinh-duong'))).json();assert.equal(empty.total,0);assert.equal(empty.rows.length,0);
    const page=await(await get('quan-tri/tai-khoan?page=2',cookies.get('quan-tri'))).json();assert.equal(page.page,2);assert.equal(page.rows.length,0);
  });
  await check('Vai trò có tài khoản nhưng chưa gắn trường không được xem dữ liệu toàn cục',async()=>{
    const source=await db.user.findUniqueOrThrow({where:{email:'quantri@nutrinest.test'}});
    await db.user.create({data:{id:userId,email:`scope-${userId}@nutrinest.test`,fullName:'Tài khoản kiểm thử phạm vi',passwordHash:source.passwordHash,roles:{create:{roleCode:'TEACHER'}}}});userCreated=true;
    const cookie=await login(`scope-${userId}@nutrinest.test`);assert.equal((await get('giao-vien',cookie)).status,403);
  });
  console.log(`\n${passed}/${passed} nhóm bảng điều khiển và phạm vi dữ liệu đạt.`);
}
main().catch(()=>{console.error(`KHÔNG ĐẠT: ${current}. Không in dữ liệu riêng tư hoặc thông tin đăng nhập.`);process.exitCode=1;}).finally(async()=>{
  try{
    if(sessionHashes.size)await db.userSession.deleteMany({where:{tokenHash:{in:[...sessionHashes]}}});
    if(userCreated){await db.userRole.deleteMany({where:{userId}});await db.user.delete({where:{id:userId}});}
    if(childCreated){await db.guardianChild.deleteMany({where:{childId}});await db.enrollment.deleteMany({where:{childId}});await db.child.delete({where:{id:childId}});}
  }catch{console.error('Cần kiểm tra dọn fixture phạm vi do bài thử tạo.');process.exitCode=1;}
  await db.$disconnect();
});
