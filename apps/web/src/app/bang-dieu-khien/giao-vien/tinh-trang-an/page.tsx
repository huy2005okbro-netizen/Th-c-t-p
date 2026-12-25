import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Tình trạng ăn | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('giao-vien','tinh-trang-an',searchParams);}
