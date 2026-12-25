import { notFound, redirect } from 'next/navigation';
import { yeuCauVaiTro } from '@/chuc-nang/xac-thuc/phien-may-chu';
import { docDuLieu, LoiApi } from '@/tien-ich/api';
import type { ThamSoTimKiem } from '@/thanh-phan/bo-cuc/noi-dung-chuc-nang';
import { BangHoSo } from './bang-ho-so';
import type { DanhSach, Loai } from './ho-so';
import './ho-so.css';

export async function trangHoSo(root:'lop-hoc'|'tre-em'|'lien-ket',searchParams:ThamSoTimKiem) {
  await yeuCauVaiTro('quan-tri');
  const raw=await searchParams;
  const tabs:Loai[]=root==='tre-em'?['tre-em','di-ung']:root==='lien-ket'?['lien-ket','phu-huynh']:['lop-hoc'];
  const kind=tabs.find(tab=>tab===(raw.muc??root));
  if (!kind) notFound();
  const path='/bang-dieu-khien/quan-tri/'+(root==='lien-ket'?'lien-ket-phu-huynh-tre':root);
  const query=new URLSearchParams();
  for(const [key,value] of Object.entries(raw)) {
    if (key!=='muc' && key!=='_rsc' && typeof value==='string' && value) query.set(key,value);
  }
  let data:DanhSach;
  try {
    data=await docDuLieu<DanhSach>('/ho-so/'+kind+'?'+query);
  } catch(error) {
    if (error instanceof LoiApi) {
      if (error.status===401||error.status===423) redirect('/dang-nhap?reason=session');
      if (error.status===403) redirect('/khong-co-quyen');
      if (error.status===404) notFound();
    }
    return <section role="alert" className="bang-loi"><h1>Chưa tải được hồ sơ</h1>
      <p>Vui lòng kiểm tra kết nối và bộ lọc.</p><a href={path}>Mở lại danh sách</a></section>;
  }
  return <BangHoSo key={kind+query.toString()} data={data} kind={kind} tabs={tabs} path={path} filters={Object.fromEntries(query)} />;
}
