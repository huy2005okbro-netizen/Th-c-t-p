import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Trẻ đã liên kết | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('phu-huynh','con-cua-toi',searchParams);}
