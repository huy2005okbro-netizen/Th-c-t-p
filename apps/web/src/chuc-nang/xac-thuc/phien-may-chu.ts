import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { Session } from './kieu';
import { backendGet } from '@/tien-ich/api';
import { coQuyen, type KhongGian } from '@/tien-ich/phan-quyen';

export const currentSession = cache(async (): Promise<Session | null> => {
  try {
    const response = await backendGet('/auth/me');
    if (!response.ok) return null;
    return await response.json() as Session;
  } catch { return null; }
});

export async function requireSession() {
  const session = await currentSession();
  if (!session) redirect('/dang-nhap?reason=session');
  return session;
}

export async function yeuCauVaiTro(area:KhongGian){
  const session=await requireSession();
  if(!coQuyen(session.account,area))redirect('/khong-co-quyen');
  return session;
}
