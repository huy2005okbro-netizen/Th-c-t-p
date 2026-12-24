import { requireSession } from '@/lib/auth-server';
import { SessionPanel } from '@/components/session-panel';

export const metadata = { title: 'Hồ sơ cá nhân | NutriNest' };
export default async function ProfilePage() {
  const session = await requireSession();
  return <main className="account-page"><SessionPanel session={session} /><section className="account-card"><p className="eyebrow">THÔNG TIN TÀI KHOẢN</p><h1>Hồ sơ cá nhân</h1><dl><div><dt>Họ và tên</dt><dd>{session.account.fullName}</dd></div><div><dt>Email</dt><dd>{session.account.email}</dd></div><div><dt>Tên đăng nhập</dt><dd>{session.account.username ?? 'Chưa được cấp — hãy dùng email'}</dd></div><div><dt>Vai trò</dt><dd>{session.account.roles.map((role) => `${role.name} (${role.code})`).join(', ')}</dd></div><div><dt>Phiên hết hạn</dt><dd>{new Date(session.expiresAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (giờ Việt Nam)</dd></div></dl></section></main>;
}
