import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Kiểm thực và lưu mẫu | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('nha-bep','kiem-thuc-luu-mau',searchParams);}
