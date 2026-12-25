import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Lớp được phân công | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('giao-vien','lop-cua-toi',searchParams);}
