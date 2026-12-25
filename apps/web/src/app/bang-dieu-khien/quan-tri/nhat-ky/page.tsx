import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Nhật ký thao tác | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('quan-tri','nhat-ky',searchParams);}
