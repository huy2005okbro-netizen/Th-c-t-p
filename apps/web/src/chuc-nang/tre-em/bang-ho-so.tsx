'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Info, Plus, Search, Inbox, Pencil, Archive, RotateCcw, Eye, Unlink, Trash2 } from 'lucide-react';
import { cap, danhMuc, tieuDe, type Loai, type Lenh, type DanhSach, type HoSo } from './ho-so';
import { MauHoSo } from './mau-ho-so';

export function BangHoSo({data,kind,tabs,path,filters}:{
  data:DanhSach;kind:Loai;tabs:Loai[];path:string;filters:Record<string,string>;
}) {
  const [dialog,setDialog]=useState<{op:Lenh|'xem';row?:HoSo}|null>(null);
  const [message,setMessage]=useState('');
  const [title,,note]=danhMuc[kind];
  const pages=Math.max(1,Math.ceil(data.total/data.pageSize));
  const href=(page:number)=>path+'?'+new URLSearchParams({...filters,muc:kind,page:String(page)});
  const open=(op:Lenh|'xem',row?:HoSo)=>{setMessage('');setDialog({op,row});};
  const school='schoolId='+data.schoolId;
  return <>
    <div className="bang-tieu-de hs-dau">
      <div><p>QUẢN TRỊ VIÊN</p><h1>{title}</h1></div>
      <button className="bang-nut-sua" onClick={()=>open('them')}><Plus size={17}/>{tieuDe(kind,'them')}</button>
    </div>
    {tabs.length>1 && <nav className="hs-the" aria-label="Nhóm hồ sơ">
      {tabs.map(tab=><Link key={tab} href={path+'?muc='+tab+'&'+school} aria-current={kind===tab?'page':undefined}>{danhMuc[tab][0]}</Link>)}
    </nav>}
    <div className="bang-ghi-chu"><Info size={17}/><p>{note}</p><span>Quản lý hồ sơ</span></div>
    <form action={path} method="get" className="bang-bo-loc hs-loc">
      <input type="hidden" name="muc" value={kind}/>
      {data.schools.length>1 ? <select name="schoolId" aria-label="Trường" defaultValue={data.schoolId}>
        {data.schools.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select> : <input type="hidden" name="schoolId" value={data.schoolId}/>}
      <label><Search size={17}/><span className="sr-only">Từ khóa tìm kiếm</span>
        <input name="q" defaultValue={filters.q} maxLength={100} placeholder={kind==='phu-huynh'?'Tìm tên, email hoặc điện thoại…':'Tìm theo mã hoặc tên…'}/></label>
      {kind==='tre-em' && <select aria-label="Lọc lớp" name="classroomId" defaultValue={filters.classroomId}>
        <option value="">Tất cả lớp</option>{data.options.rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
      </select>}
      {!cap(kind) && <select aria-label="Lọc trạng thái" name="status" defaultValue={filters.status}>
        <option value="">Mọi trạng thái</option><option value="active">Hoạt động</option><option value="inactive">Đã ngừng</option>
      </select>}
      <button>Tìm kiếm</button>
      <Link href={path+'?muc='+kind+'&'+school}>Bỏ bộ lọc</Link>
    </form>
    {message && <p role="status" className="bang-da-luu">{message}</p>}
    <section className="bang-du-lieu hs-bang" aria-label={title}>
      {data.rows.length ? <div className="bang-cuon">
        <table>
          <thead><tr>{data.columns.map(c=><th scope="col" key={c}>{c}</th>)}<th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.rows.map(row=>{
            const f=row.fields;
            const action=row.active?'ngung':'khoi-phuc';
            const Icon=kind==='di-ung'?Trash2:kind==='lien-ket'?Unlink:row.active?Archive:RotateCcw;
            return <tr key={f.id??f.childId+(f.guardianId??f.allergenId)}>
              {row.values.map((v,i)=><td key={i}>{i===row.values.length-1 && kind!=='di-ung'
                ? <span className={row.active?'hs-hieu-luc':'hs-ngung'}>{v}</span> : v}</td>)}
              <td><div className="hs-nut">
                {row.details && <button onClick={()=>open('xem',row)}><Eye size={15}/>Chi tiết</button>}
                {row.locked ? <span>{kind==='phu-huynh'?'Tài khoản nhiều vai trò':'Trẻ đã ngừng học'}</span> : <>
                  {(row.active||kind==='lien-ket') && <button onClick={()=>open('sua',row)}><Pencil size={14}/>{row.active?'Sửa':'Xác minh'}</button>}
                  {(row.active||!cap(kind)) && <button className={row.active?'hs-canh-bao':''} onClick={()=>open(action,row)}>
                    <Icon size={14}/>{row.active?(kind==='di-ung'?'Gỡ':kind==='lien-ket'?'Thu hồi':'Ngừng'):'Khôi phục'}</button>}
                </>}
              </div></td>
            </tr>;
          })}</tbody>
        </table>
      </div>:<div className="bang-trong"><Inbox size={34}/><h2>Chưa có dữ liệu phù hợp</h2><p>Thử bỏ bộ lọc hoặc thêm hồ sơ mới.</p></div>}
      <div className="bang-phan-trang">
        <span>{data.total} bản ghi · Trang {data.page}/{pages}</span>
        <nav aria-label="Phân trang">{data.page>1&&<Link href={href(data.page-1)}>Trang trước</Link>}{data.page<pages&&<Link href={href(data.page+1)}>Trang sau</Link>}</nav>
      </div>
    </section>
    {dialog && <MauHoSo {...dialog} data={data} kind={kind} childId={filters.childId} close={result=>{setDialog(null);setMessage(result??'');}}/>}
  </>;
}
