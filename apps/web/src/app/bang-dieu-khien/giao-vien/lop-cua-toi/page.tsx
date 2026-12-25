import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Lớp của tôi | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('giao-vien','lop-cua-toi',searchParams);}
