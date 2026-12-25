'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown, ArrowRight, BookOpen, Check, ChevronRight,
  CircleHelp, Clock3, Code2, ExternalLink, Heart, LayoutDashboard,
  Leaf, Menu, RefreshCw, Server, ShieldCheck, Sprout, Utensils,
  Users, Wifi, WifiOff, X,
} from 'lucide-react';
import { GardenPlate } from './minh-hoa-bua-an';

type Health = {
  status: 'ok'; service: 'nutrinest-api'; version: string; timestamp: string; uptime: number;
};
type Connection = {
  state: 'loading' | 'online' | 'offline';
  data: Health | null;
  latency: number | null;
  checkedAt: string | null;
  error: string | null;
};

const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001').replace(/\/+$/, '');
const endpoint = `${apiBase}/api/health`;
const initial: Connection = { state: 'loading', data: null, latency: null, checkedAt: null, error: null };

function isHealth(value: unknown): value is Health {
  if (!value || typeof value !== 'object') return false;
  const body = value as Record<string, unknown>;
  return body.status === 'ok' && body.service === 'nutrinest-api' &&
    typeof body.version === 'string' && typeof body.timestamp === 'string' &&
    !Number.isNaN(Date.parse(body.timestamp)) && typeof body.uptime === 'number' &&
    Number.isFinite(body.uptime) && body.uptime >= 0;
}

function formatTime(value: string | null) {
  return value ? new Date(value).toLocaleTimeString('vi-VN', { hour12: false }) : '—';
}

export function HealthDashboard({ authenticated = false }: { authenticated?: boolean }) {
  const [connection, setConnection] = useState<Connection>(initial);
  const [menuOpen, setMenuOpen] = useState(false);
  const controller = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    const timer = setTimeout(() => request.abort(), 5000);
    setConnection((previous) => ({ ...previous, state: 'loading', error: null }));
    const start = performance.now();
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: request.signal });
      if (!response.ok) throw new Error(`API trả về HTTP ${response.status}.`);
      const data: unknown = await response.json();
      if (!isHealth(data)) throw new Error('Phản hồi API không đúng định dạng health.');
      if (controller.current !== request) return;
      setConnection({ state: 'online', data, latency: Math.round(performance.now() - start), checkedAt: new Date().toISOString(), error: null });
    } catch (error: unknown) {
      if (controller.current !== request) return;
      const message = request.signal.aborted ? 'Yêu cầu quá thời gian chờ 5 giây.' :
        error instanceof TypeError ? 'Không thể kết nối. Kiểm tra Backend, URL API và cấu hình CORS.' :
        error instanceof Error ? error.message : 'Không thể kết nối API.';
      setConnection({ state: 'offline', data: null, latency: null, checkedAt: new Date().toISOString(), error: message });
    } finally {
      clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    const interval = setInterval(() => void checkHealth(), 30000);
    return () => {
      clearInterval(interval);
      const current = controller.current;
      controller.current = null;
      current?.abort();
    };
  }, [checkHealth]);

  const online = connection.state === 'online';
  const loading = connection.state === 'loading';
  const statusText = loading ? 'Đang kiểm tra kết nối' : online ? 'Kết nối thành công' : 'Chưa kết nối được API';

  return (
    <div className="app-shell">
      {menuOpen && <button className="sidebar-overlay" aria-label="Đóng menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Điều hướng chính">
        <a href="#" className="brand" onClick={() => setMenuOpen(false)}><span className="brand-mark"><Sprout size={27} strokeWidth={1.7} /></span><span>Nutri<span className="brand-light">Nest</span><small>ƯƠM MẦM KHỎE MẠNH</small></span></a>
        <button className="mobile-close icon-button" aria-label="Đóng menu" onClick={() => setMenuOpen(false)}><X size={20} /></button>
        <p className="nav-label">KHÔNG GIAN QUẢN LÝ</p>
        <nav>
          <a href="#overview" className="nav-item active" aria-current="page" onClick={() => setMenuOpen(false)}><LayoutDashboard size={19} />Tổng quan<span className="nav-dot" /></a>
          <button className="nav-item" disabled title="Phát triển trong các buổi sau"><Utensils size={19} />Thực đơn<span className="soon-tag">Sắp có</span></button>
          <button className="nav-item" disabled title="Phát triển trong các buổi sau"><Users size={19} />Trẻ & lớp học<span className="soon-tag">Sắp có</span></button>
          <button className="nav-item" disabled title="Phát triển trong các buổi sau"><Heart size={19} />Dinh dưỡng<span className="soon-tag">Sắp có</span></button>
        </nav>
        <div className="sidebar-note"><span className="note-sprout"><Leaf size={23} /></span><h3>Bữa ăn nhỏ, tương lai lớn.</h3><p>Cùng chăm chút dinh dưỡng cho những năm tháng đầu đời.</p><span className="note-line" /></div>
        <div className="sidebar-bottom"><a href="#guide" onClick={() => setMenuOpen(false)}><CircleHelp size={18} />Hướng dẫn bắt đầu<ChevronRight size={16} /></a><div className="workspace-avatar"><span>NN</span><div><strong>Không gian NutriNest</strong><small>Phiên bản khởi tạo · v0.1.0</small></div></div></div>
      </aside>

      <div className="main-shell" id="overview">
        <header className="topbar"><div className="flex items-center gap-3"><button className="mobile-menu icon-button" aria-label="Mở menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={22} /></button><span className="breadcrumb">Không gian quản lý</span><ChevronRight size={14} className="breadcrumb-arrow" /><strong>Tổng quan</strong></div><div className="topbar-right"><a className="auth-nav-link" href={authenticated ? '/tai-khoan' : '/dang-nhap'}>{authenticated ? 'Tài khoản của tôi' : 'Đăng nhập'}</a><span className="session-pill"><span />Buổi 01 · Khởi tạo</span><span className="user-avatar" title="Không gian khởi tạo">NN</span></div></header>

        <main>
          <div className="page-heading"><div><p className="eyebrow">MỖI NGÀY MỘT CHÚT LỚN KHÔN</p><h1>Chào mừng đến với NutriNest<span className="heading-leaf"><Leaf size={26} /></span></h1><p>Nơi những bữa ăn lành mạnh bắt đầu.</p></div><span className="workspace-label"><span className="status-dot" />Không gian phát triển</span></div>

          <section className="hero" aria-labelledby="hero-title"><div className="hero-copy"><span className="hero-kicker"><Sprout size={15} />CHĂM SÓC TỪ NHỮNG ĐIỀU NHỎ NHẤT</span><h2 id="hero-title">Chăm từng bữa nhỏ.<br />Nuôi những <em>ước mơ lớn.</em></h2><p>Người bạn đồng hành trong quản lý khẩu phần ăn<br className="desktop-break" /> và chăm sóc dinh dưỡng cho trẻ mầm non.</p><a href="#connection" className="primary-button">Khám phá nền tảng<ArrowDown size={16} /></a><div className="hero-footnote"><ShieldCheck size={15} /><span>Tận tâm với dinh dưỡng · An tâm mỗi ngày</span></div></div><div className="hero-art"><GardenPlate /><span className="art-caption">Một khởi đầu lành, vạn điều tốt đẹp.</span></div></section>

          <div className="section-heading" id="connection"><div><h2>Nền tảng sẵn sàng</h2><p>Theo dõi kết nối và trạng thái hệ thống của bạn.</p></div><span className="auto-refresh"><Clock3 size={14} />Tự cập nhật mỗi 30 giây</span></div>

          <section className="status-grid" aria-label="Trạng thái nền tảng">
            <article className={`connection-card ${connection.state}`}><div className="card-top"><span className="icon-tile"><Wifi size={21} /></span><span className={`small-status ${connection.state}`}><span />{loading ? 'Đang kiểm tra' : online ? 'Hoạt động' : 'Mất kết nối'}</span></div><p className="card-label">KẾT NỐI BACKEND</p><div aria-live="polite" aria-atomic="true" role="status"><h3 data-testid="connection-status">{statusText}</h3><p className="card-description">{connection.error ?? (loading ? 'Đang gửi yêu cầu đến NutriNest API…' : 'Web đã nhận phản hồi trực tiếp từ API.')}</p></div><div className="connection-bottom"><span><span className={`status-dot ${online ? '' : 'muted'}`} />{online ? 'HTTP 200 OK' : loading ? 'Đang gửi yêu cầu…' : 'Chờ Backend sẵn sàng'}</span><button onClick={() => void checkHealth()} disabled={loading} className="refresh-button"><RefreshCw size={14} className={loading ? 'spin' : ''} />Kiểm tra lại</button></div></article>
            <article className="metric-card"><span className="icon-tile warm"><Clock3 size={21} /></span><p className="card-label">THỜI GIAN PHẢN HỒI</p><div className="metric-number">{online ? connection.latency : '—'}{online && <span>ms</span>}</div><p className="card-description">{online ? 'Đo từ trình duyệt đến Backend' : 'Hiển thị khi kết nối thành công'}</p><div className="metric-footer"><span className="tiny-dot" />Lần kiểm tra: <strong data-testid="checked-at">{formatTime(connection.checkedAt)}</strong></div></article>
            <article className="metric-card"><span className="icon-tile lavender"><Server size={21} /></span><p className="card-label">DỊCH VỤ API</p><h3 className="service-name">{online ? connection.data?.service : 'NutriNest API'}</h3><p className="card-description">NestJS · TypeScript</p><div className="metric-footer"><span className="code-tag">GET</span><a href={endpoint} target="_blank" rel="noreferrer">/api/health<ExternalLink size={12} /></a></div></article>
          </section>

          <section className="details-grid">
            <article className="panel response-panel"><div className="panel-heading"><div><span className="panel-icon"><Code2 size={18} /></span><h2>Phản hồi từ API</h2></div><span className="json-label">JSON</span></div><div className="endpoint-row"><span className="code-tag">GET</span><code>{endpoint}</code><a href={endpoint} target="_blank" rel="noreferrer" aria-label="Mở API health trong tab mới"><ExternalLink size={14} /></a></div><div className="code-window"><div className="code-window-top"><div><i /><i /><i /></div><span>health.response.json</span><span>{online ? '200 OK' : loading ? 'Đang tải…' : 'Chưa có phản hồi'}</span></div><pre data-testid="api-response"><code>{connection.data ? JSON.stringify(connection.data, null, 2) : loading ? '// Đang chờ phản hồi từ Backend…' : '// Chưa nhận được phản hồi hợp lệ.\n// Khởi động Backend và nhấn “Kiểm tra lại”.'}</code></pre></div><div className="panel-footnote">{online ? <ShieldCheck size={14} /> : <WifiOff size={14} />}<span>{online ? 'Dữ liệu thực tế · Không sử dụng phản hồi giả lập' : 'Trạng thái được xác định từ yêu cầu thực tế trên trình duyệt'}</span></div></article>

            <article className="panel milestone-panel"><div className="panel-heading"><div><span className="panel-icon"><Sprout size={18} /></span><h2>Khởi đầu vững vàng</h2></div><span className="milestone-tag">BUỔI 01</span></div><p className="milestone-intro">Những viên gạch đầu tiên cho hành trình<br className="desktop-break" /> chăm sóc dinh dưỡng toàn diện.</p><ul className="milestones"><li><span className="check-circle"><Check size={13} /></span><div><strong>Giao diện Web</strong><p>Next.js, TypeScript & Tailwind CSS</p></div><span className="port-tag">:3000</span></li><li><span className="check-circle"><Check size={13} /></span><div><strong>Nền tảng Backend</strong><p>NestJS, cấu hình CORS & môi trường</p></div><span className="port-tag">:3001</span></li><li><span className={`check-circle ${online ? '' : 'pending'}`}>{online ? <Check size={13} /> : <Clock3 size={13} />}</span><div><strong>Kết nối Web ↔ API</strong><p>{online ? 'Đã xác nhận phản hồi health thành công' : 'Đang chờ xác nhận kết nối trực tiếp'}</p></div></li></ul><div className="next-step"><span><Leaf size={17} /></span><p><strong>Tiếp theo trên hành trình</strong><br />Cơ sở dữ liệu, thực đơn & quản lý khẩu phần.</p><ArrowRight size={17} /></div></article>
          </section>

          <section className="guide-strip" id="guide"><div className="guide-icon"><BookOpen size={21} /></div><div><h2>Góc nhỏ cho buổi khởi đầu</h2><p>Chạy <code>npm run dev</code> tại thư mục gốc để mở cả Web và API. Xem README để cài đặt trên Windows.</p></div><a href="https://github.com/huy2005okbro-netizen/Th-c-t-p#readme" target="_blank" rel="noreferrer">Xem hướng dẫn<ArrowRight size={16} /></a></section>
          <footer className="page-footer"><span><Sprout size={14} />NutriNest · Ươm mầm khỏe mạnh</span><span>Được vun đắp bằng sự quan tâm<Heart size={12} /></span><span>Buổi 01 <span className="footer-divider">/</span> v0.1.0</span></footer>
        </main>
      </div>
    </div>
  );
}
