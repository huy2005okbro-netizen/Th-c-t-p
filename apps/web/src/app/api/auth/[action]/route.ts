import { NextRequest, NextResponse } from 'next/server';
import { backendUrl, SESSION_COOKIE } from '@/lib/auth-server';

export const runtime = 'nodejs';
const json = (message: string, status: number) => NextResponse.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });

async function proxy(request: NextRequest, action: string) {
  const isPost = request.method === 'POST';
  if ((isPost && !['login', 'logout'].includes(action)) || (!isPost && action !== 'me')) return json('Không tìm thấy đường dẫn yêu cầu.', 404);
  if (isPost && (request.headers.get('origin') !== request.nextUrl.origin || request.headers.get('x-nutrinest-request') !== '1')) {
    return json('Nguồn yêu cầu không hợp lệ. Vui lòng thao tác từ Web NutriNest.', 403);
  }
  if (isPost && request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json('Yêu cầu phải dùng dữ liệu JSON.', 415);
  let body: string | undefined;
  if (isPost) {
    const reader = request.body?.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 8192) { await reader.cancel(); return json('Dữ liệu yêu cầu quá lớn.', 413); }
        parts.push(value);
      }
    }
    body = Buffer.concat(parts).toString('utf8') || '{}';
  }
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const headers: Record<string, string> = {};
    if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) headers.cookie = `${SESSION_COOKIE}=${token}`;
    if (isPost) {
      headers['Content-Type'] = 'application/json';
      headers['X-NutriNest-Request'] = '1';
      headers.Origin = request.headers.get('origin')!;
    }
    const upstream = await fetch(backendUrl(`/auth/${action}`), {
      method: request.method, headers, body, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    const response = new NextResponse(await upstream.text(), {
      status: upstream.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
    const cookie = upstream.headers.get('set-cookie');
    if (cookie?.startsWith(`${SESSION_COOKIE}=`)) response.headers.set('Set-Cookie', cookie);
    return response;
  } catch { return json('Chưa kết nối được dịch vụ đăng nhập. Vui lòng thử lại sau.', 503); }
}

export async function GET(request: NextRequest, context: RouteContext<'/api/auth/[action]'>) {
  return proxy(request, (await context.params).action);
}
export async function POST(request: NextRequest, context: RouteContext<'/api/auth/[action]'>) {
  return proxy(request, (await context.params).action);
}
