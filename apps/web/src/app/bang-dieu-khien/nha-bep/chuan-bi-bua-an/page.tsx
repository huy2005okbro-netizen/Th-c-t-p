import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Chuẩn bị bữa ăn | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('nha-bep','chuan-bi-bua-an',searchParams);}
