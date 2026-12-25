import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Báo nghỉ | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('phu-huynh','bao-nghi',searchParams);}
