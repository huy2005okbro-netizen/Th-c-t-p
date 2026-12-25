import Link from 'next/link';
export const metadata={title:'Không tìm thấy | NutriNest'};
export default function NotFound(){return <main className="forbidden-page"><p className="eyebrow">KHÔNG TÌM THẤY</p><h1>Không tìm thấy thông tin</h1><p>Đường dẫn không tồn tại hoặc dữ liệu không nằm trong phạm vi bạn được phép xem.</p><Link href="/bang-dieu-khien" className="primary-button">Về bảng điều khiển</Link></main>;}
