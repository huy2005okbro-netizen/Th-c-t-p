import { requireSession } from '@/chuc-nang/xac-thuc/phien-may-chu';
import { KhungBangDieuKhien } from '@/thanh-phan/bo-cuc/khung-bang-dieu-khien';
import './bang-dieu-khien.css';

export const metadata={title:'Bảng điều khiển | NutriNest'};
export default async function DashboardLayout({children}:{children:React.ReactNode}){
  const session=await requireSession();
  return <KhungBangDieuKhien session={session}>{children}</KhungBangDieuKhien>;
}
