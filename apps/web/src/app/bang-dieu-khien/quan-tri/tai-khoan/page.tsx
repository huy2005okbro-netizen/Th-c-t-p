import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Tài khoản và vai trò | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('quan-tri','tai-khoan',searchParams);}
