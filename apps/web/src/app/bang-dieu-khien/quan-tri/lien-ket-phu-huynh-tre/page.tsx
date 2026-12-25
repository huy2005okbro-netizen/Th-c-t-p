import { trangHoSo } from '@/chuc-nang/tre-em/trang-ho-so';
import type { ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata = { title: 'Liên kết phụ huynh–trẻ | NutriNest' };
export default function Page({searchParams}:ThamSoTrang) {
  return trangHoSo('lien-ket',searchParams);
}
