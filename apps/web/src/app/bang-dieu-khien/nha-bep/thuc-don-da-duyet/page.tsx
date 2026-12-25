import { hienThiDanhMuc, type ThamSoTrang } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';

export const metadata = { title: 'Thực đơn đã duyệt | NutriNest' };
export default function Page({ searchParams }: ThamSoTrang) {
  return hienThiDanhMuc('nha-bep', 'thuc-don-da-duyet', searchParams);
}
