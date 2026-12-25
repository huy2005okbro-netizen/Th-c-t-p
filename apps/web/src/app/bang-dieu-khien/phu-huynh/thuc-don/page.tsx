import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Thực đơn | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('phu-huynh','thuc-don',searchParams);}
