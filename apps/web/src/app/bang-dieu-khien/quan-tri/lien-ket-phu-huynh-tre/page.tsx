import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata = { title: 'Liên kết phụ huynh–trẻ | NutriNest' };
export default function Page({ searchParams }: ThamSoTrang) {
  return hienThiDanhMuc('quan-tri', 'lien-ket-phu-huynh-tre', searchParams);
}
