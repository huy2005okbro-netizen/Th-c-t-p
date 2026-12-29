import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, Info, Leaf, ShieldCheck } from 'lucide-react';
import { yeuCauVaiTro } from '@/chuc-nang/xac-thuc/phien-may-chu';
import { KHONG_GIAN, duongDanKhongGian, type KhongGian } from '@/tien-ich/phan-quyen';
import { docDuLieu, layDanhMuc, LoiApi, type BoLoc, type TongQuan } from '@/tien-ich/api';
import { BangDuLieuChung } from '@/thanh-phan/bang-bieu/bang-du-lieu';
import { BoLocDanhSach } from '@/thanh-phan/bieu-mau/bo-loc';
import { layDuLieuThucDon } from '@/chuc-nang/thuc-don/truy-van';
import { layDuLieuTreEm } from '@/chuc-nang/tre-em/truy-van';
import { layDuLieuDiemDanh } from '@/chuc-nang/diem-danh/truy-van';
import { layDuLieuKho } from '@/chuc-nang/kho/truy-van';
import { layDuLieuBaoCao } from '@/chuc-nang/bao-cao/truy-van';
import { BangNguyenLieu, type DanhSachNguyenLieu } from '@/chuc-nang/nguyen-lieu/bang-nguyen-lieu';

export type ThamSoTimKiem=Promise<Record<string,string|string[]|undefined>>;
export type ThamSoTrang={searchParams:ThamSoTimKiem};
function loiDuLieu(error:unknown){
  if(error instanceof LoiApi){if([401,423].includes(error.status))redirect('/dang-nhap?reason=session');if(error.status===403)redirect('/khong-co-quyen');if(error.status===404)notFound();}
  return <section className="bang-loi" role="alert"><h1>Chưa tải được dữ liệu</h1><p>{error instanceof LoiApi&&error.status===400?'Bộ lọc chưa hợp lệ. Hãy bỏ bộ lọc và thử lại.':'Dịch vụ tạm thời chưa phản hồi. Bạn có thể tải lại trang để thử lại.'}</p><Link href="/bang-dieu-khien">Về tổng quan</Link></section>;
}
export async function hienThiTongQuan(area:KhongGian){
  await yeuCauVaiTro(area);
  let data:TongQuan;
  try{data=await docDuLieu<TongQuan>(`/bang-dieu-khien/${area}`);}catch(error){return loiDuLieu(error);}
  const config=KHONG_GIAN[area];
  return <><div className="bang-tieu-de"><p>MỖI NGÀY MỘT CHÚT LỚN KHÔN</p><h1>Tổng quan</h1><span>{config.description}</span></div>
    <section className="bang-chao"><div><span><Leaf size={15}/>KHÔNG GIAN {config.name.toLocaleUpperCase('vi-VN')}</span><h2>Cùng chăm chút<br/>những bữa ăn lành.</h2><p>Mọi thông tin dưới đây được lấy từ dữ liệu đã lưu trong phạm vi bạn được phép xem.</p></div><ShieldCheck size={88} strokeWidth={1}/></section>
    <section className="bang-so-lieu" aria-label="Số liệu trong phạm vi được phép">{data.metrics.map(metric=><article key={metric.label}><p>{metric.label}</p><strong>{metric.value.toLocaleString('vi-VN')}</strong><small>Dữ liệu hiện có</small></article>)}</section>
    <div className="bang-tieu-de-nho"><h2>Chức năng của bạn</h2><span>Cập nhật lúc {new Date(data.updatedAt).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</span></div>
    <section className="bang-cac-muc" aria-label="Danh mục chức năng">{data.modules.map(module=><Link key={module.slug} href={`${duongDanKhongGian(area)}/${module.slug}`}><span className="bang-bieu-tuong"><Leaf size={20}/></span><h3>{module.title}</h3><p>Xem dữ liệu trong phạm vi được phép</p><span className="bang-mo-muc">Mở danh sách<ArrowRight size={16}/></span></Link>)}</section>
    <p className="bang-che-do"><Info size={17}/>{area==='quan-tri'?'Quản lý lớp, trẻ, phụ huynh và dị ứng trong các mục hồ sơ.':area==='ban-giam-hieu'?'Bạn có thể duyệt hoặc trả lại phiên bản đang chờ duyệt.':area==='giao-vien'?'Bạn có thể sửa điểm danh và mức ăn đã lưu trong lớp phụ trách.':area==='dinh-duong'?'Bạn có thể thêm nguyên liệu, cập nhật dưỡng chất và khai báo chất gây dị ứng.':'Các danh mục hiện hỗ trợ tra cứu dữ liệu đã lưu.'}</p>
  </>;
}

export async function hienThiDanhMuc(area:KhongGian,section:string,searchParams:ThamSoTimKiem){
  await yeuCauVaiTro(area);
  const config=KHONG_GIAN[area];const sections:Record<string,string>=config.sections;
  if(!Object.hasOwn(sections,section))notFound();
  const raw=await searchParams;const filters:BoLoc={};
  if (section === 'nguyen-lieu' && (area === 'dinh-duong' || area === 'nha-bep')) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
      if (key === '_rsc') continue;
      if (!['page','q','category','status'].includes(key) || typeof value !== 'string') return loiDuLieu(new LoiApi(400));
      if (value) query.set(key, value);
    }
    const path = duongDanKhongGian(area) + '/nguyen-lieu';
    try {
      const data = await docDuLieu<DanhSachNguyenLieu>(path + '?' + query);
      return <BangNguyenLieu key={path + query} path={path} data={data} filters={Object.fromEntries(query)}
        canEdit={area === 'dinh-duong' && !data.readOnly} />;
    } catch (error) { return loiDuLieu(error); }
  }
  for(const [key,value]of Object.entries(raw)){
    if(key==='_rsc')continue;
    if(!['page','q','childId','classroomId'].includes(key)||typeof value!=='string')return loiDuLieu(new LoiApi(400));
    filters[key as keyof BoLoc]=value;
  }
  let data;
  try{
    const loader=['thuc-don','thuc-don-da-duyet','duyet-thuc-don','canh-bao','mon-an','khau-phan','du-tru','chi-phi'].includes(section)?layDuLieuThucDon:
      ['lop-hoc','tre-em','lien-ket-phu-huynh-tre','lop-cua-toi','con-cua-toi'].includes(section)?layDuLieuTreEm:
      ['diem-danh','bao-nghi','chot-suat','tinh-trang-an'].includes(section)?layDuLieuDiemDanh:
      ['chuan-bi-bua-an','kho','nha-cung-cap','kiem-thuc-luu-mau'].includes(section)?layDuLieuKho:
      ['bao-cao','nhat-ky'].includes(section)?layDuLieuBaoCao:layDanhMuc;
    data=await loader(area,section,filters);
  }catch(error){return loiDuLieu(error);}
  const path=`${duongDanKhongGian(area)}/${section}`;
  return <><div className="bang-tieu-de"><p>{config.name.toLocaleUpperCase('vi-VN')}</p><h1>{data.title}</h1><span>Danh sách lấy trực tiếp từ dữ liệu hiện có.</span></div><div className="bang-ghi-chu"><Info size={18}/><p>{data.note}</p><span>{data.readOnly?'Chế độ xem':section==='duyet-thuc-don'?'Xét duyệt':'Cập nhật theo lớp'}</span></div><BoLocDanhSach path={path} filters={filters}/><BangDuLieuChung key={path} data={data} path={path} filters={filters}/></>;
}
