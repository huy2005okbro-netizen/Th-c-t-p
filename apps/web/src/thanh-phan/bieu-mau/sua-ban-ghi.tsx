'use client';

import { useId, useRef, useState, useTransition } from 'react';
import type { ThaoTac } from '@/tien-ich/api';
import { luuThayDoi } from '@/chuc-nang/xac-thuc/ghi-theo-quyen';

const choices = {
  review: [['APPROVE','Duyệt thực đơn'],['RETURN','Trả lại để chỉnh sửa']],
  attendance: [['PRESENT','Có mặt'],['ABSENT','Vắng'],['EXCUSED','Nghỉ có phép']],
  consumption: [['FINISHED','Ăn hết'],['PARTIAL','Ăn một phần'],['SKIPPED','Không ăn']],
};

export function SuaBanGhi({id,action,summary,onSaved}:{
  id:string; action:ThaoTac; summary:string; onSaved:(message:string)=>void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [value,setValue] = useState('');
  const [reason,setReason] = useState('');
  const [error,setError] = useState('');
  const [pending,start] = useTransition();
  const review = action.kind === 'review';
  const heading = review ? 'Xét duyệt thực đơn' : action.kind === 'attendance' ? 'Sửa điểm danh' : 'Sửa tình trạng ăn';
  const required = value !== 'APPROVE';
  if (action.blocked && !review) return <span>{action.blocked}</span>;

  return <>
    <button type="button" className="bang-nut-sua" onClick={()=>{
      setError(''); setValue(''); setReason(''); onSaved(''); dialog.current?.showModal();
    }}>{review?'Xét duyệt':'Chỉnh sửa'}</button>
    <dialog ref={dialog} aria-labelledby={title} className="bang-hop-thoai" onCancel={event=>{if(pending)event.preventDefault();}}>
      <form onSubmit={event=>{
        event.preventDefault();
        if (pending || !value || (required && !reason.trim())) return;
        start(async()=>{
          const message = await luuThayDoi(action.kind,id,action.revision,value,reason.trim());
          if (message) { setError(message); return; }
          dialog.current?.close();
          onSaved(value==='APPROVE'?'Đã duyệt thực đơn.':value==='RETURN'?'Đã trả lại thực đơn để chỉnh sửa.':'Đã lưu thay đổi và ghi lịch sử.');
        });
      }}>
        <h2 id={title}>{heading}</h2>
        <p>{summary}</p>
        {action.blocked && <p role="alert">{action.blocked} Bạn vẫn có thể trả lại.</p>}
        <label>{review?'Quyết định':'Trạng thái mới'}
          <select required disabled={pending} value={value} onChange={event=>setValue(event.target.value)}>
            <option value="" disabled>Chọn một phương án</option>
            {choices[action.kind].map(([key,name])=>
              <option key={key} value={key} disabled={key===action.current || (key==='APPROVE' && !!action.blocked)}>{name}</option>)}
          </select>
        </label>
        <label>{required?'Lý do (bắt buộc)':'Ghi chú (không bắt buộc)'}
          <textarea rows={3} maxLength={500} disabled={pending} required={required} value={reason} onChange={event=>setReason(event.target.value)}/>
        </label>
        {error && <p role="alert">{error}</p>}
        <div>
          <button type="button" disabled={pending} onClick={()=>dialog.current?.close()}>Hủy</button>
          <button className="bang-nut-sua" disabled={pending||!value||(required&&!reason.trim())}>
            {pending?'Đang lưu…':value==='APPROVE'?'Xác nhận duyệt':value==='RETURN'?'Xác nhận trả lại':'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </dialog>
  </>;
}
