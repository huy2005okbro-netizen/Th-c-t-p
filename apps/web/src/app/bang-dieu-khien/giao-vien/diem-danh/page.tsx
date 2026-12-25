import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Điểm danh | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('giao-vien','diem-danh',searchParams);}
