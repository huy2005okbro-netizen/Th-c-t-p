import { trangHoSo } from '@/chuc-nang/tre-em/trang-ho-so';
import type { ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata = { title: 'Lớp học | NutriNest' };
export default function Page({searchParams}:ThamSoTrang) {
  return trangHoSo('lop-hoc',searchParams);
}
