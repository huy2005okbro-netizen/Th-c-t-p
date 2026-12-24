import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NutriNest | Khởi đầu cho những bữa ăn lành',
  description: 'Hệ thống quản lý khẩu phần ăn trẻ mầm non. Kết nối nhà trường và gia đình, xác thực tài khoản theo vai trò.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
