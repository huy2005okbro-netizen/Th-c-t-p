import Link from 'next/link';
import { redirect } from 'next/navigation';
import { backendGet, requireSession } from '@/lib/auth-server';
import type { Account } from '@/lib/auth-types';
import { SessionPanel } from '@/components/session-panel';

export const metadata = { title: 'Quản lý tài khoản | NutriNest' };
export default async function AccountsPage() {
  const session = await requireSession();
  if (!session.account.roles.some((role) => role.code === 'ADMIN')) redirect('/khong-co-quyen');
  const response = await backendGet('/accounts').catch(() => null);
  if (response?.status === 401 || response?.status === 423) redirect('/dang-nhap?reason=session');
  if (response?.status === 403) redirect('/khong-co-quyen');
  const accounts: (Account & { isActive: boolean })[] = response?.ok ? (await response.json()).accounts : [];
  return <main className="account-page"><SessionPanel session={session} /><section className="account-card"><p className="eyebrow">QUẢN TRỊ HỆ THỐNG</p><h1>Danh sách tài khoản</h1><p>Hiển thị tối đa 50 tài khoản. Thao tác tạo, sửa và khóa sẽ được bổ sung ở buổi quản lý tài khoản.</p>
    {!response?.ok ? <p role="alert" className="auth-message error">Chưa tải được danh sách. Vui lòng thử lại sau.</p> : <div className="account-table-wrap"><table><thead><tr><th>Họ và tên</th><th>Email / tên đăng nhập</th><th>Vai trò</th><th>Trạng thái</th></tr></thead><tbody>{accounts.map((account) => <tr key={account.id}><td>{account.fullName}</td><td>{account.email}<small>{account.username ?? 'Chưa được cấp'}</small></td><td>{account.roles.map((role) => role.name).join(', ')}</td><td>{account.isActive ? 'Hoạt động' : 'Đã khóa'}</td></tr>)}</tbody></table></div>}
    <Link href="/tong-quan" className="back-home">Về tổng quan</Link></section></main>;
}
