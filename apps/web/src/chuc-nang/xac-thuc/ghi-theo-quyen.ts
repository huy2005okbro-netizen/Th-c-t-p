'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { backendUrl, SESSION_COOKIE, type ThaoTac } from '@/tien-ich/api';
import { danhMuc, type Loai, type Lenh } from '../tre-em/ho-so';
import { yeuCauVaiTro } from './phien-may-chu';

const routes = {
  review: ['ban-giam-hieu', 'duyet-thuc-don'],
  attendance: ['giao-vien', 'diem-danh'],
  consumption: ['giao-vien', 'tinh-trang-an'],
} as const;

export async function luuThayDoi(kind: ThaoTac['kind'], id: string, revision: number, value: string, reason: string) {
  if (typeof kind !== 'string' || !Object.hasOwn(routes,kind) || typeof id !== 'string' ||
    !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id) || !Number.isSafeInteger(revision) ||
    typeof value !== 'string' || typeof reason !== 'string' || reason.length > 500) {
    return 'Dữ liệu gửi đi chưa hợp lệ.';
  }
  const [area,section] = routes[kind];
  await yeuCauVaiTro(area);
  return ghi('/bang-dieu-khien/'+area+'/'+section+'/'+id,{value,reason,revision});
}

export async function luuHoSo(kind:Loai, op:Lenh, data:Record<string,string>) {
  await yeuCauVaiTro('quan-tri');
  if (typeof kind!=='string' || !Object.hasOwn(danhMuc,kind) || !['them','sua','ngung','khoi-phuc'].includes(op)) {
    return 'Thao tác không hợp lệ.';
  }
  return ghi('/ho-so/'+kind+'/'+op,data);
}

export async function luuNguyenLieu(id: string | null, data: Record<string, unknown>) {
  await yeuCauVaiTro('dinh-duong');
  if (id !== null && (typeof id !== 'string' || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id))) {
    return { field: 'form', message: 'Mã nguyên liệu không hợp lệ.' };
  }
  let field = 'form';
  const message = await ghi('/bang-dieu-khien/dinh-duong/nguyen-lieu/' + (id ?? 'them'), data, code => {
    if (code.startsWith('INGREDIENT_')) field = code.slice('INGREDIENT_'.length);
  });
  return message ? { field, message } : null;
}

async function ghi(path:string, data:Record<string,unknown>, onErrorCode?: (code: string) => void) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const origin = (await headers()).get('origin');
  if (!origin || !token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return 'Vui lòng tải lại trang và đăng nhập lại.';
  let response: Response;
  try {
    response = await fetch(backendUrl(path), {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Origin: origin, 'X-NutriNest-Request':'1', 'Content-Type':'application/json', Cookie: SESSION_COOKIE+'='+token },
      body: JSON.stringify(data),
    });
  } catch { return 'Chưa xác nhận được kết quả. Hãy tải lại trang để kiểm tra trước khi thử lại.'; }
  if ([401,423].includes(response.status)) redirect('/dang-nhap?reason=session');
  if (!response.ok) {
    const error = await response.json().catch(()=>null);
    if (typeof error?.code === 'string') onErrorCode?.(error.code);
    if (response.status === 403 && error?.code !== 'SELF_APPROVAL') redirect('/khong-co-quyen');
    if ([400,403,404,409].includes(response.status) && typeof error?.message === 'string') return error.message as string;
    return 'Chưa thể lưu dữ liệu. Hãy tải lại trang và thử lại.';
  }
  revalidatePath('/bang-dieu-khien','layout');
  return null;
}
