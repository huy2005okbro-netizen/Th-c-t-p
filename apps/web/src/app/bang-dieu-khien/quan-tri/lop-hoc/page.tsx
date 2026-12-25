import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Lớp học | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('quan-tri','lop-hoc',searchParams);}
