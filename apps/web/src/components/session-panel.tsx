'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LogOut, ShieldCheck, UserRound } from 'lucide-react';
import type { Session } from '@/lib/auth-types';
import { roleDescriptions } from '@/lib/auth-types';

export function SessionPanel({ session }: { session: Session }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const loggingOut = useRef(false);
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

  return <section className="session-panel" aria-label="Tài khoản đang đăng nhập"><div className="session-summary"><span className="auth-icon"><UserRound size={22} /></span><div><p className="eyebrow">KHÔNG GIAN CỦA BẠN</p><h2>{session.account.fullName}</h2><p>{session.account.email}</p><div className="role-badges">{session.account.roles.map((role) => <span key={role.code}><ShieldCheck size={13} />{role.name}</span>)}</div></div></div>
    <div className="session-actions"><Link href="/tong-quan">Tổng quan</Link><Link href="/tai-khoan">Hồ sơ cá nhân</Link>{session.account.roles.some((role) => role.code === 'ADMIN') && <Link href="/quan-tri">Quản lý tài khoản</Link>}<button onClick={logout} disabled={pending}><LogOut size={16} />{pending ? 'Đang đăng xuất…' : 'Đăng xuất'}</button></div>
    <p className="role-description">{session.account.roles.map((role) => roleDescriptions[role.code]).join(' ')}</p>{error && <p role="alert" className="auth-message error">{error}</p>}
  </section>;
}
