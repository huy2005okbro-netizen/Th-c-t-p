import 'dotenv/config';
import {chromium} from '@playwright/test';
import {randomUUID, createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';

const db=new pg.Client({connectionString:process.env.DATABASE_URL});
let browser;
let current='Kiểm tra môi trường thử';
async function run() {
  assert.match(new URL(process.env.DATABASE_URL).pathname,/^\/nutrinest_spec_verify_\d+$/);
  await db.connect();
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'msedge',headless:true});
  const page=await browser.newPage({baseURL:'http://localhost:3100',viewport:{width:1360,height:940}});
  page.setDefaultTimeout(8000);
  const button=name=>page.getByRole('button',{name,exact:true});
  const form=page.getByRole('dialog');
  const control=name=>form.locator('[name="'+name+'"]');
  const row=key=>page.locator('tbody tr').filter({hasText:key}).first();
  const tag=randomUUID().slice(0,7).toUpperCase();
  const path='/bang-dieu-khien/quan-tri/';
  async function open(section,action) {
    await page.goto(path+section);
    await page.locator('.bang-phien button:enabled').waitFor();
    if(action)await button(action).click();
  }
  async function save(name='Lưu hồ sơ') {
    await form.getByRole('button',{name,exact:true}).click();
    await form.waitFor({state:'hidden'});
    await page.locator('.bang-da-luu').waitFor();
  }
  async function select(name,part) {
    const value=await control(name).locator('option').filter({hasText:part}).first().getAttribute('value');
    await control(name).selectOption(value);
  }
  const act=(key,action)=>row(key).getByRole('button',{name:action,exact:true}).click();
  await page.goto('/dang-nhap');
  await page.locator('.login-form button[type=submit]:enabled').waitFor();
  await page.getByLabel('Email hoặc tên đăng nhập',{exact:true}).fill('quantri');
  await page.locator('#password').evaluate((e,v)=>e.value=v,process.env.SEED_DEMO_PASSWORD);
  await button('Đăng nhập').click();
  await page.waitForURL(/bang-dieu-khien\/quan-tri$/);
  // Chỉ thử ghi khi phiên Web nằm trên bản sao kiểm thử.
  const cookie=(await page.context().cookies()).find(c=>c.name==='nutrinest_session');
  const hash=createHash('sha256').update(cookie.value).digest('hex');
  assert.equal((await db.query('SELECT id FROM user_sessions WHERE token_hash=$1',[hash])).rowCount,1);

  current='Lớp học';
  await open('lop-hoc','Thêm lớp học');
  await control('code').fill('WEB-'+tag);
  await control('name').fill('Lớp '+tag);
  await control('ageGroup').selectOption('NURSERY');
  await control('teacherIds').first().check();
  await save();
  await act(tag,'Sửa');await control('name').fill('Lớp đã sửa '+tag);await save();
  await row('Lớp đã sửa '+tag).waitFor();
  console.log('ĐẠT tạo, sửa và phân công lớp.');

  current='Tài khoản phụ huynh';
  await open('lien-ket-phu-huynh-tre?muc=phu-huynh','Thêm phụ huynh');
  await control('fullName').fill('Phụ huynh '+tag);
  await control('email').fill(tag+'@example.invalid');
  await control('password').evaluate((e,v)=>e.value=v,randomUUID());
  await control('verified').check();
  await save();
  await act(tag,'Sửa');await control('phone').fill('0900000000');await save();
  console.log('ĐẠT tạo và sửa phụ huynh.');

  current='Tạo trẻ có liên kết';
  await open('tre-em','Thêm trẻ');
  await control('code').fill('WEB-'+tag);await control('fullName').fill('Trẻ '+tag);
  await control('dateOfBirth').fill('2023-01-02');await control('gender').selectOption('OTHER');
  await select('classroomId',tag);await select('guardianId',tag);
  await control('relationship').fill('Người giám hộ');await control('verified').check();await save();
  await act(tag,'Sửa');await control('fullName').fill('Trẻ đã sửa '+tag);await save();
  await act(tag,'Chi tiết');
  await form.getByText('Phụ huynh '+tag,{exact:false}).waitFor();
  console.log('ĐẠT tạo trẻ, liên kết, chỉnh sửa và xem chi tiết.');

  current='Dị ứng trên điện thoại';
  await page.setViewportSize({width:390,height:844});
  await form.getByRole('link',{name:'Quản lý dị ứng'}).click();
  await button('Thêm dị ứng').click();
  assert.ok(await form.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.ok(await control('childId').inputValue());
  await control('allergenId').selectOption({index:1});await control('severity').selectOption('MILD');
  await control('source').fill('Nguồn thử');await control('confirmed').check();await save();
  await act(tag,'Sửa');await control('severity').selectOption('MODERATE');await control('confirmed').check();await save();
  await act(tag,'Gỡ');await control('reason').fill('Kiểm thử');await form.getByRole('checkbox').check();await save('Xác nhận');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('ĐẠT thêm, sửa, gỡ dị ứng và kiểm tra kích thước thiết bị di động.');

  current='Thu hồi liên kết, ngừng và khôi phục';
  await open('lien-ket-phu-huynh-tre');
  await act(tag,'Thu hồi');await save('Xác nhận');
  for (const section of ['tre-em','lop-hoc','lien-ket-phu-huynh-tre?muc=phu-huynh']){
    await open(section);await act(tag,'Ngừng');await save('Xác nhận');
    await row(tag).getByRole('button',{name:'Khôi phục'}).waitFor();
  }
  await act(tag,'Khôi phục');await save('Xác nhận');
  console.log('ĐẠT thu hồi liên kết, ngừng hồ sơ và khôi phục phụ huynh.');
}
run().catch(e=>{console.error('KHÔNG ĐẠT',current,e.name);process.exitCode=1;}).finally(async()=>{await browser?.close();await db.end();});
