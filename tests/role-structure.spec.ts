import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { AREAS } from '../apps/api/src/dashboard/dashboard.config';

test.use({trace:'off',screenshot:'off',video:'off'});
const password=parse(readFileSync('apps/api/.env','utf8')).SEED_DEMO_PASSWORD;
if(!password)throw new Error('Cần mật khẩu mẫu cục bộ; không đưa vào log.');
const accounts=['quantri','bangiamhieu','dinhduong','nhanvienbep','giaovien','phuhuynh'];
const areas=Object.keys(AREAS) as (keyof typeof AREAS)[];
async function login(page:Page,identifier:string){
  await page.goto('/dang-nhap');await expect(page.getByRole('button',{name:'Đăng nhập',exact:true})).toBeEnabled();
  await page.getByLabel('Email hoặc tên đăng nhập',{exact:true}).fill(identifier);
  await page.locator('#password').evaluate((input,value)=>{(input as HTMLInputElement).value=value;},password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
}

for(let index=0;index<areas.length;index++){
  const area=areas[index];const config=AREAS[area];
  test(`${config.name}: đúng tổng quan, menu và toàn bộ danh mục dùng dữ liệu thật`,async({page})=>{
    test.setTimeout(120000);
    await login(page,accounts[index]);await expect(page).toHaveURL(new RegExp(`/bang-dieu-khien/${area}$`));
    const nav=page.getByRole('navigation',{name:'Điều hướng chức năng'});
    await expect(nav.getByRole('link')).toHaveCount(Object.keys(config.sections).length+1);
    await expect(page.getByRole('region',{name:'Số liệu trong phạm vi được phép'})).toBeVisible();
    for(const [section,title]of Object.entries(config.sections)){
      await page.goto(`/bang-dieu-khien/${area}/${section}`);
      await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
      await expect(page.getByText('Chế độ xem',{exact:true})).toBeVisible();
      const response=await page.request.get(`http://localhost:3001/api/bang-dieu-khien/${area}/${section}`);expect(response.status()).toBe(200);const data=await response.json();
      if(data.rows.length){await expect(page.locator('.bang-du-lieu tbody tr')).toHaveCount(data.rows.length);await expect(page.locator('.bang-du-lieu tbody tr').first()).toContainText(data.rows[0].values[0]);}
      else await expect(page.getByRole('heading',{name:'Chưa có dữ liệu phù hợp'})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    for(const other of areas.filter(value=>value!==area)){await page.goto(`/bang-dieu-khien/${other}`);await expect(page).toHaveURL(/khong-co-quyen/);}
    await page.goto(`/bang-dieu-khien/${area}`);
    await page.screenshot({path:`artifacts/khong-gian-${area}.png`,fullPage:true});
    await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();await expect(page).toHaveURL(/reason=logout/);
  });
}

test('Bộ lọc tìm kiếm, trạng thái trống và lỗi bộ lọc không dùng dữ liệu giả',async({page})=>{
  await login(page,'dinhduong');await expect(page).toHaveURL(/bang-dieu-khien\/dinh-duong$/);
  await page.goto('/bang-dieu-khien/dinh-duong/nguyen-lieu');
  await page.getByRole('textbox',{name:'Từ khóa tìm kiếm'}).fill('Gạo');await page.getByRole('button',{name:'Tìm kiếm',exact:true}).click();
  await expect(page.locator('tbody')).toContainText('Gạo');
  await page.getByRole('textbox',{name:'Từ khóa tìm kiếm'}).fill('khongkhop-dulieu-kiemthu');await page.getByRole('button',{name:'Tìm kiếm',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Chưa có dữ liệu phù hợp'})).toBeVisible();
  await page.goto('/bang-dieu-khien/dinh-duong/nguyen-lieu?page=0');await expect(page.getByRole('alert').filter({hasText:'Chưa tải được dữ liệu'})).toBeVisible();
  await expect(page.locator('.bang-du-lieu')).toHaveCount(0);
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();await expect(page).toHaveURL(/reason=logout/);
});

test('Mobile dùng cùng bố cục, mở/đóng điều hướng và xem lớp được phân công',async({page})=>{
  await page.setViewportSize({width:390,height:844});await login(page,'giaovien');await expect(page).toHaveURL(/bang-dieu-khien\/giao-vien$/);
  await page.getByRole('button',{name:'Mở điều hướng',exact:true}).click();
  const nav=page.getByRole('navigation',{name:'Điều hướng chức năng'});await expect(nav.getByRole('link',{name:'Lớp của tôi',exact:true})).toBeVisible();
  await nav.getByRole('link',{name:'Lớp của tôi',exact:true}).click();await expect(page).toHaveURL(/lop-cua-toi$/);
  await expect(page.getByRole('button',{name:'Mở điều hướng'})).toHaveAttribute('aria-expanded','false');
  await expect(page.getByRole('heading',{name:'Lớp của tôi',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'artifacts/bang-dieu-khien-mobile.png',fullPage:true});
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();await expect(page).toHaveURL(/reason=logout/);
});

test('Đường dẫn cũ được chuyển hướng và trang riêng vẫn chặn người chưa đăng nhập',async({page})=>{
  await page.goto('/bang-dieu-khien/giao-vien/diem-danh');await expect(page).toHaveURL(/dang-nhap/);
  await login(page,'quantri');await expect(page).toHaveURL(/bang-dieu-khien\/quan-tri$/);
  for(const [old,target]of [['/tong-quan','/bang-dieu-khien/quan-tri'],['/quan-tri','/bang-dieu-khien/quan-tri/tai-khoan'],['/tai-khoan','/bang-dieu-khien/tai-khoan']]){
    await page.goto(old);expect(new URL(page.url()).pathname).toBe(target);
  }
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();await expect(page).toHaveURL(/reason=logout/);
});
