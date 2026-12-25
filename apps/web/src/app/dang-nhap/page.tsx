import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Sprout, ShieldCheck, Leaf, ArrowLeft } from 'lucide-react';
import { currentSession } from '@/chuc-nang/xac-thuc/phien-may-chu';
import { LoginForm } from '@/thanh-phan/bieu-mau/mau-dang-nhap';
import { GardenPlate } from '@/thanh-phan/bo-cuc/minh-hoa-bua-an';

export const metadata = { title: 'Đăng nhập | NutriNest' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  if (await currentSession()) redirect('/bang-dieu-khien');
  const reason = (await searchParams).reason;
  return <main className="auth-layout">
    <section className="login-story"><Link href="/" className="brand"><span className="brand-mark"><Sprout size={27} /></span><span>Nutri<span className="brand-light">Nest</span><small>ƯƠM MẦM KHỎE MẠNH</small></span></Link>
      <div className="login-story-copy"><p className="eyebrow">CÙNG NHAU CHĂM CHÚT MỖI NGÀY</p><h1>Bữa ăn lành.<br /><em>Mầm xanh lớn.</em></h1><p>Một không gian kết nối nhà trường và gia đình,<br />để mỗi bữa ăn đều trọn vẹn sự quan tâm.</p></div>
      <div className="login-illustration"><GardenPlate /></div><p className="login-story-footer"><Leaf size={17} />Chăm từng bữa nhỏ. Nuôi những ước mơ lớn.</p>
    </section>
    <section className="login-side"><div className="login-card"><span className="auth-icon"><ShieldCheck size={25} /></span><p className="eyebrow">CHÀO MỪNG BẠN TRỞ LẠI</p><h2>Đăng nhập NutriNest</h2><p className="auth-subtitle">Tiếp tục hành trình chăm sóc những mầm xanh.</p>
      {reason === 'session' && <p className="auth-message" role="status">Vui lòng đăng nhập để tiếp tục. Phiên cũ có thể đã hết hạn hoặc tài khoản đã ngừng hoạt động.</p>}
      {reason === 'logout' && <p className="auth-message" role="status">Bạn đã đăng xuất an toàn.</p>}
      <LoginForm /><Link href="/" className="back-home"><ArrowLeft size={15} />Về trang kiểm tra kết nối</Link>
    </div><p className="login-bottom"><ShieldCheck size={14} />Kết nối an toàn · Quyền truy cập theo vai trò</p></section>
  </main>;
}
