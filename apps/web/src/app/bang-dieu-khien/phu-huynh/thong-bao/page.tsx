import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Thông báo | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('phu-huynh','thong-bao',searchParams);}
