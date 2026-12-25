'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, ArrowRight, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !ready) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    if (!String(values.get('identifier') ?? '').trim() || !values.get('password')) {
      setError('Vui lòng nhập email hoặc tên đăng nhập và mật khẩu.');
      (form.elements.namedItem(!String(values.get('identifier') ?? '').trim() ? 'identifier' : 'password') as HTMLInputElement).focus();
      return;
    }
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-NutriNest-Request': '1' },
        body: JSON.stringify({ identifier: values.get('identifier'), password: values.get('password') }),
        signal: AbortSignal.timeout(12000),
      });
      const body = await response.json();
      // Không giữ mật khẩu trong state, localStorage hoặc query string.
      const password = form.elements.namedItem('password') as HTMLInputElement;
      password.value = '';
      if (!response.ok) { setError(body.message ?? 'Không đăng nhập được. Vui lòng thử lại.'); return; }
      window.location.replace('/bang-dieu-khien');
    } catch { setError('Chưa kết nối được dịch vụ đăng nhập. Vui lòng thử lại sau.'); }
    finally { (form.elements.namedItem('password') as HTMLInputElement).value = ''; setPending(false); }
  }

  return <form onSubmit={submit} className="login-form" aria-busy={pending || !ready} method="post" action="/api/auth/login" noValidate>
    <label htmlFor="identifier">Email hoặc tên đăng nhập</label>
    <div className="auth-input-wrap"><Mail size={18} /><input id="identifier" name="identifier" autoComplete="username" placeholder="Nhập email hoặc tên đăng nhập" required maxLength={254} disabled={pending} autoCapitalize="none" spellCheck={false} /></div>
    <label htmlFor="password">Mật khẩu</label>
    <div className="auth-input-wrap"><LockKeyhole size={18} /><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Nhập mật khẩu của bạn" required maxLength={1024} disabled={pending} /><button type="button" className="password-toggle" aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
    {error && <p className="auth-message error" role="alert">{error}</p>}
    <button className="primary-button login-submit" type="submit" disabled={pending || !ready}>{pending ? <><LoaderCircle size={18} className="spin" />Đang xác thực…</> : <>Đăng nhập<ArrowRight size={18} /></>}</button>
    <p className="login-support">Cần hỗ trợ truy cập?<br /><span>Liên hệ quản trị viên của trường để kiểm tra tài khoản.</span></p>
  </form>;
}
