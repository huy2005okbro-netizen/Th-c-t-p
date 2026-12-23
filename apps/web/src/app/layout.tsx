import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NutriNest | Khởi đầu cho những bữa ăn lành',
  description: 'Hệ thống quản lý khẩu phần ăn trẻ mầm non. Buổi 1: thiết lập nền tảng và kiểm tra kết nối API.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
