import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { yeuCauVaiTro } from '@/chuc-nang/xac-thuc/phien-may-chu';
import { docDuLieu, LoiApi } from '@/tien-ich/api';
import { ChiTietNguyenLieu, type DuLieuChiTiet } from '@/chuc-nang/nguyen-lieu/chi-tiet-nguyen-lieu';

export const metadata = { title: 'Dinh dưỡng nguyên liệu | NutriNest' };
const path = '/bang-dieu-khien/dinh-duong/nguyen-lieu';

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ grams?: string | string[] }>;
}) {
  await yeuCauVaiTro('dinh-duong');
  const { id } = await params;
  const { grams = '100' } = await searchParams;
  if (!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)) notFound();
  let data: DuLieuChiTiet;
  try {
    if (typeof grams !== 'string') throw new LoiApi(400);
    data = await docDuLieu<DuLieuChiTiet>(path + '?' + new URLSearchParams({ id, grams }));
  } catch (error) {
    const status = error instanceof LoiApi ? error.status : 503;
    if (status === 401 || status === 423) redirect('/dang-nhap?reason=session');
    if (status === 403) redirect('/khong-co-quyen');
    if (status === 404) notFound();
    return <section className="bang-loi" role="alert">
      <h1>{status === 400 ? 'Khối lượng chưa hợp lệ' : 'Chưa tải được dữ liệu dinh dưỡng'}</h1>
      <Link href={path+'/'+id}>Mở lại chi tiết nguyên liệu</Link>
    </section>;
  }
  if (data.readOnly || !data.rows[0]?.nutrition) notFound();
  return <ChiTietNguyenLieu key={id+grams} path={path} data={data}/>;
}
