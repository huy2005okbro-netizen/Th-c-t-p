import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Session } from './auth-types';

export const SESSION_COOKIE = 'nutrinest_session';
export function backendUrl(path: string) {
  const origin = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  const url = new URL(origin);
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin || url.username || url.password) {
    throw new Error('Cấu hình địa chỉ Backend chưa hợp lệ.');
  }
  return `${origin}/api${path}`;
}

export async function backendGet(path: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return fetch(backendUrl(path), { headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
    cache: 'no-store', signal: AbortSignal.timeout(8000) });
}

export async function currentSession(): Promise<Session | null> {
  try {
    const response = await backendGet('/auth/me');
    if (!response.ok) return null;
    return await response.json() as Session;
  } catch { return null; }
}

export async function requireSession() {
  const session = await currentSession();
  if (!session) redirect('/dang-nhap?reason=session');
  return session;
}
