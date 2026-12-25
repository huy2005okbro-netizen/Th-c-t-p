import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Tính khẩu phần | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('dinh-duong','khau-phan',searchParams);}
