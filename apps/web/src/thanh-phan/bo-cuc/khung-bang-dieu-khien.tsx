'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ShieldCheck } from 'lucide-react';
import type { Session } from '@/chuc-nang/xac-thuc/kieu';
import { cacKhongGian, KHONG_GIAN, laKhongGian, duongDanKhongGian } from '@/tien-ich/phan-quyen';
import { ThanhBen } from '@/thanh-phan/dieu-huong/thanh-ben';
import { SessionPanel } from '@/thanh-phan/dieu-huong/thong-tin-phien';

export function KhungBangDieuKhien({session,children}:{session:Session;children:React.ReactNode}){
  const pathname=usePathname();const available=cacKhongGian(session.account);const segment=pathname.split('/')[2]??'';
  const area=laKhongGian(segment)&&available.includes(segment)?segment:available[0];
  const [open,setOpen]=useState(false);const toggle=useRef<HTMLButtonElement>(null);const sidebar=useRef<HTMLElement>(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';sidebar.current?.querySelector<HTMLAnchorElement>('a')?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);toggle.current?.focus();}};window.addEventListener('keydown',key);return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',key);};},[open]);
  if(!area)return <main className="bang-khong-quyen">Tài khoản chưa có không gian được cấp quyền.</main>;
  return <div className="bang-khung">{open&&<button className="bang-man-che" aria-label="Đóng điều hướng" onClick={()=>setOpen(false)}/>}
    <aside ref={sidebar} className={`bang-thanh-ben ${open?'dang-mo':''}`} aria-label="Thanh điều hướng"><button className="bang-dong-menu" aria-label="Đóng điều hướng" onClick={()=>{setOpen(false);toggle.current?.focus();}}><X size={20}/></button><ThanhBen area={area} onNavigate={()=>setOpen(false)}/></aside>
    <div className="bang-phan-chinh"><header className="bang-thanh-tren"><div className="bang-vi-tri"><button ref={toggle} className="bang-mo-menu" aria-label="Mở điều hướng" aria-expanded={open} disabled={!ready} onClick={()=>setOpen(true)}><Menu size={21}/></button><span>Không gian làm việc</span><strong>{KHONG_GIAN[area].name}</strong></div><SessionPanel session={session}/></header>
      {available.length>1&&<nav className="bang-doi-vai-tro" aria-label="Chuyển không gian">{available.map(value=><Link key={value} href={duongDanKhongGian(value)} aria-current={value===area?'page':undefined}>{KHONG_GIAN[value].name}</Link>)}</nav>}
      <main className="bang-noi-dung">{children}</main><footer className="bang-chan-trang"><span>NutriNest · Ươm mầm khỏe mạnh</span><span><ShieldCheck size={14}/>Thông tin theo quyền được cấp</span></footer>
    </div>
  </div>;
}
