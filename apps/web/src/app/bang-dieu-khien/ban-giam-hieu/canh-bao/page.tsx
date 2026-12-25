import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Cảnh báo | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('ban-giam-hieu','canh-bao',searchParams);}
