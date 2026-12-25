import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Nhà cung cấp | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('nha-bep','nha-cung-cap',searchParams);}
