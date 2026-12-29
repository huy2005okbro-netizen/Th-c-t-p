import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata = { title: 'Nguyên liệu | NutriNest' };
export default function Page({ searchParams }: ThamSoTrang) {
  return hienThiDanhMuc('nha-bep', 'nguyen-lieu', searchParams);
}
