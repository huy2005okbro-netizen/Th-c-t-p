'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LogOut, UserRound } from 'lucide-react';
import type { Session } from '@/chuc-nang/xac-thuc/kieu';

export function SessionPanel({ session }: { session: Session }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const loggingOut = useRef(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    let active = true;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
        if (active && !loggingOut.current && [401, 403, 423].includes(response.status)) window.location.replace('/dang-nhap?reason=session');
      } catch { /* Lỗi mạng không tự xóa phiên còn hợp lệ. */ }
    };
    void check();
    const timer = setInterval(() => void check(), 60000);
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', check);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', check); window.removeEventListener('pageshow', check); document.removeEventListener('visibilitychange', check); };
  }, []);

  async function logout() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    setPending(true); setError('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-NutriNest-Request': '1' }, body: '{}', signal: AbortSignal.timeout(12000) });
      if (!response.ok) { loggingOut.current = false; setError('Chưa thể thu hồi phiên. Vui lòng thử đăng xuất lại.'); return; }
      window.location.replace('/dang-nhap?reason=logout');
    } catch { loggingOut.current = false; setError('Chưa kết nối được API để đăng xuất. Vui lòng thử lại.'); }
    finally { setPending(false); }
  }

  return <section className="bang-phien" aria-label="Tài khoản đang đăng nhập"><Link href="/bang-dieu-khien/tai-khoan" className="bang-nguoi-dung" aria-label="Hồ sơ cá nhân"><span><UserRound size={18}/></span><div><strong>{session.account.fullName}</strong><small>{session.account.roles.map(role=>role.name).join(', ')}</small></div></Link>
    <button onClick={logout} disabled={pending||!ready} aria-label={pending?'Đang đăng xuất…':'Đăng xuất'}><LogOut size={16}/><span>{pending?'Đang đăng xuất…':'Đăng xuất'}</span></button>{error&&<p role="alert" className="auth-message error">{error}</p>}
  </section>;
}
