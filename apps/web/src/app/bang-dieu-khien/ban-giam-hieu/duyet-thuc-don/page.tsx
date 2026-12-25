import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Duyệt thực đơn | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('ban-giam-hieu','duyet-thuc-don',searchParams);}
