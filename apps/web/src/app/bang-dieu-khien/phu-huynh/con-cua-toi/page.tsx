import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Con của tôi | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('phu-huynh','con-cua-toi',searchParams);}
