import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata={title:"Dự trù | NutriNest"};
export default function Page({searchParams}:ThamSoTrang){return hienThiDanhMuc('dinh-duong','du-tru',searchParams);}
