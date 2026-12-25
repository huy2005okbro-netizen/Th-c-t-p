import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Kho | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('nha-bep','kho',searchParams);}
