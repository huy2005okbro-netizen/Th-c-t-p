import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Món ăn | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('dinh-duong','mon-an',searchParams);}
