import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Hồ sơ trẻ | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('quan-tri','tre-em',searchParams);}
