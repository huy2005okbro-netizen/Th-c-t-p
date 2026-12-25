'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { backendUrl, SESSION_COOKIE, type ThaoTac } from '@/tien-ich/api';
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
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const origin = (await headers()).get('origin');
  if (!origin || !token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return 'Vui lòng tải lại trang và đăng nhập lại.';
  const path = '/bang-dieu-khien/' + area + '/' + section;
  let response: Response;
  try {
    response = await fetch(backendUrl(path + '/' + id), {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Origin: origin, 'X-NutriNest-Request':'1', 'Content-Type':'application/json', Cookie: SESSION_COOKIE+'='+token },
      body: JSON.stringify({ value, reason, revision }),
    });
  } catch { return 'Chưa xác nhận được kết quả. Hãy tải lại trang để kiểm tra trước khi thử lại.'; }
  if ([401,423].includes(response.status)) redirect('/dang-nhap?reason=session');
  if (!response.ok) {
    const error = await response.json().catch(()=>null);
    if (response.status === 403 && error?.code !== 'SELF_APPROVAL') redirect('/khong-co-quyen');
    if ([400,403,404,409].includes(response.status) && typeof error?.message === 'string') return error.message as string;
    return 'Chưa thể lưu dữ liệu. Hãy tải lại trang và thử lại.';
  }
  revalidatePath('/bang-dieu-khien','layout');
  return null;
}
