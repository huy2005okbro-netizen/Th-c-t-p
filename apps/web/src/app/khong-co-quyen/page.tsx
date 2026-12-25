import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function ForbiddenPage() {
  return <main className="forbidden-page"><ShieldAlert size={46} /><p className="eyebrow">QUYỀN TRUY CẬP</p><h1>Bạn không có quyền truy cập</h1><p>Chức năng này dành cho vai trò được cấp phép. Liên hệ quản trị viên nếu bạn cần hỗ trợ.</p><Link href="/bang-dieu-khien" className="primary-button">Về không gian của bạn</Link></main>;
}
