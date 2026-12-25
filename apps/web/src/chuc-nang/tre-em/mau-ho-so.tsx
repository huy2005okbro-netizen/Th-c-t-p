'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { luuHoSo } from '@/chuc-nang/xac-thuc/ghi-theo-quyen';
import { cap, tieuDe, type Loai, type Lenh, type DanhSach, type HoSo, type TuyChon } from './ho-so';

const choices=(map:Record<string,string>)=>Object.entries(map).map(([id,name])=>({id,name}));
const ages=choices({NURSERY:'Nhà trẻ',KINDERGARTEN_3_4:'Mẫu giáo 3–4 tuổi',KINDERGARTEN_4_5:'Mẫu giáo 4–5 tuổi',KINDERGARTEN_5_6:'Mẫu giáo 5–6 tuổi'});
const gender=choices({MALE:'Nam',FEMALE:'Nữ',OTHER:'Khác'});
const levels=choices({MILD:'Nhẹ',MODERATE:'Trung bình',SEVERE:'Nặng'});

export function MauHoSo({data,kind,row,op,childId,close}:{
  data:DanhSach;kind:Loai;row?:HoSo;op:Lenh|'xem';childId?:string;close:(message?:string)=>void;
}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [error,setError]=useState('');
  const [pending,start]=useTransition();
  const [guardian,setGuardian]=useState('');
  const [room,setRoom]=useState(row?.fields.classroomId??'');
  const f=row?.fields??{};
  const options=data.options;
  const create=op==='them', editing=op==='sua'||create;
  const title=op==='xem'?'Chi tiết hồ sơ trẻ':tieuDe(kind,op);
  const prefix='/bang-dieu-khien/quan-tri/';
  const childFilter='&schoolId='+data.schoolId+'&childId='+f.id;
  useEffect(()=>{const dialog=ref.current!;dialog.showModal();return ()=>dialog.close();},[]);

  function select(name:string,text:string,list:TuyChon[],initial?:string,optional=false) {
    return <label>{text}<select name={name} required={!optional} defaultValue={initial??f[name]??''}
      onChange={event=>{if(name==='guardianId')setGuardian(event.target.value);if(name==='classroomId')setRoom(event.target.value);}}>
      <option value="">{optional?'Liên kết sau':'Chọn '+text.toLocaleLowerCase('vi')}</option>
      {list.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
    </select></label>;
  }
  function text(name:string,label:string,maxLength:number,optional=false) {
    return <label>{label}<input name={name} defaultValue={f[name]} maxLength={maxLength} required={!optional}/></label>;
  }
  function check(name:string,label:string,required=false) {
    return <label className="hs-check"><input type="checkbox" name={name} value="1" required={required} defaultChecked={f[name]==='1'}/>{label}</label>;
  }
  function submit(form:HTMLFormElement) {
    if (pending||op==='xem') return;
    const fields=new FormData(form);
    const body:Record<string,string>={schoolId:data.schoolId};
    for(const [k,v] of fields) body[k]=String(v);
    if (kind==='lop-hoc' && editing) body.teacherIds=fields.getAll('teacherIds').join(',');
    if (row) {
      if (!cap(kind)) body.id=f.id;
      else {
        body.childId=f.childId;
        if (kind==='di-ung') body.allergenId=f.allergenId;
        else body.guardianId=f.guardianId;
      }
    }
    setError('');
    start(async()=>{
      const result=await luuHoSo(kind,op,body);
      if(result){setError(result);return;}
      close(title+' thành công.');
    });
  }
  return <dialog className="bang-hop-thoai hs-dialog" ref={ref} aria-labelledby="hs-title"
    onCancel={e=>{e.preventDefault();if(!pending)close();}}>
    <form onSubmit={event=>{event.preventDefault();submit(event.currentTarget);}}>
      <header><h2 id="hs-title">{title}</h2><button type="button" aria-label="Đóng" disabled={pending} onClick={()=>close()}><X size={20}/></button></header>
      {row && <p>{row.values.slice(0,kind==='di-ung'||kind==='lien-ket'?3:2).join(' · ')}</p>}
      {op==='xem' ? <div className="hs-chi-tiet">
        <strong>{row?.values.slice(2).join(' · ')}</strong>
        {Object.entries(row?.details??{}).map(([name,lines])=><section key={name}><h3>{name}</h3>
          {lines.length?lines.map((line,i)=><div key={i}>{line}</div>):<div>Chưa ghi nhận</div>}</section>)}
        <nav><Link href={prefix+'tre-em?muc=di-ung'+childFilter}>Quản lý dị ứng</Link>
          <Link href={prefix+'lien-ket-phu-huynh-tre?muc=lien-ket'+childFilter}>Quản lý liên kết</Link></nav>
      </div> : editing ? <div className="hs-form">
        {kind==='lop-hoc' && <>
          {text('code','Mã lớp',30)}{text('name','Tên lớp',100)}
          {select('academicYearId','Năm học',options.years,f.academicYearId??options.years[0]?.id)}
          {select('ageGroup','Nhóm tuổi',ages)}
          <label>Sức chứa<input name="capacity" type="number" min="1" required defaultValue={f.capacity??'30'}/></label>
          <fieldset><legend>Giáo viên phụ trách</legend>
            {options.teachers.map(t=><label className="hs-check" key={t.id}><input type="checkbox" name="teacherIds" value={t.id}
              defaultChecked={f.teacherIds?.split(',').includes(t.id)}/>{t.name}</label>)}
            {!options.teachers.length && 'Chưa có giáo viên hoạt động.'}
          </fieldset>
        </>}
        {kind==='tre-em' && <>
          {text('code','Mã trẻ',30)}{text('fullName','Họ tên trẻ',150)}
          <label>Ngày sinh<input type="date" name="dateOfBirth" max={data.today} required defaultValue={f.dateOfBirth}/></label>
          {select('gender','Giới tính',gender)}
          {select('classroomId','Lớp học',options.rooms)}
          {(create||room!==f.classroomId) && <label>{create?'Ngày vào lớp':'Ngày chuyển lớp'}<input name="startsOn" type="date" required
            defaultValue={data.today} min={create?undefined:data.today}/></label>}
          <label className="hs-rong">Lưu ý ăn riêng (nếu có)<textarea rows={2} maxLength={1000} name="medicalNotes" defaultValue={f.medicalNotes}/></label>
          {create && select('guardianId','Phụ huynh đã xác minh',options.parents,'',true)}
          {guardian && <>{text('relationship','Quan hệ với trẻ',50)}{check('verified','Đã xác minh quan hệ giữa phụ huynh và trẻ',true)}</>}
        </>}
        {kind==='phu-huynh' && <>
          {text('fullName','Họ tên phụ huynh',150)}
          <label>Email đăng nhập<input name="email" type="email" required maxLength={254} defaultValue={f.email}/></label>
          {text('phone','Điện thoại (nếu có)',30,true)}
          {create && <label>Mật khẩu (ít nhất 10 ký tự)<input type="password" name="password" autoComplete="new-password" minLength={10} maxLength={256} required/></label>}
          {check('verified','Đã xác minh danh tính phụ huynh')}
          {!create && <p>Đổi email hoặc bỏ xác minh sẽ thu hồi phiên và liên kết. Bạn cần xác minh lại từng liên kết.</p>}
        </>}
        {kind==='lien-ket' && <>
          {create && select('childId','Trẻ',options.children,childId)}
          {create && select('guardianId','Phụ huynh đã xác minh',options.parents)}
          {text('relationship','Quan hệ với trẻ',50)}
          {check('primary','Đặt làm người liên hệ chính thay cho liên hệ hiện tại')}
          {check('verified','Đã xác minh quan hệ giữa phụ huynh và trẻ',true)}
        </>}
        {kind==='di-ung' && <>
          {create && select('childId','Trẻ',options.children,childId)}
          {create && select('allergenId','Tác nhân dị ứng',options.allergens)}
          {select('severity','Mức độ',levels)}
          {text('source','Nguồn xác nhận',500)}
          <label className="hs-rong">Ghi chú (nếu có)<textarea name="notes" rows={2} maxLength={1000} defaultValue={f.notes}/></label>
          {check('confirmed','Đã đối chiếu thông tin với người phụ trách',true)}
        </>}
      </div> : op==='khoi-phuc' ? <p>Hồ sơ sẽ hoạt động trở lại từ hôm nay. Liên kết đã thu hồi cần được xác minh lại.</p> :
        kind==='di-ung'?<><p>Gỡ tác nhân khỏi danh sách hiện tại và lưu bản cũ trong lịch sử của trẻ.</p>
          {text('reason','Lý do gỡ dị ứng',500)}<label className="hs-check"><input type="checkbox" required/>Đã xác nhận việc gỡ với người phụ trách</label></> :
        <p>{kind==='lien-ket'?'Phụ huynh sẽ mất quyền xem dữ liệu của trẻ này.':kind==='phu-huynh'?
          'Tài khoản sẽ bị ngừng, thu hồi các phiên và liên kết từ hôm nay.':'Hồ sơ sẽ ngừng hoạt động từ hôm nay. Lịch sử vẫn được giữ lại.'}</p>}
      {error && <p role="alert">{error}</p>}
      {op!=='xem' && <footer>
        <button type="button" disabled={pending} onClick={()=>close()}>Hủy</button>
        <button className={'bang-nut-sua '+(op==='ngung'?'hs-do':'')} disabled={pending}>
          {pending?'Đang lưu…':editing?'Lưu hồ sơ':'Xác nhận'}
        </button>
      </footer>}
    </form>
  </dialog>;
}
