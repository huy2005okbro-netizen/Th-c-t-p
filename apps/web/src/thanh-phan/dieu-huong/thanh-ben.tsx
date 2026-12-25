'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sprout, LayoutDashboard, ChevronRight, UserRound, ExternalLink } from 'lucide-react';
import { KHONG_GIAN, duongDanKhongGian, type KhongGian } from '@/tien-ich/phan-quyen';

export function ThanhBen({area,onNavigate}:{area:KhongGian;onNavigate:()=>void}){
  const pathname=usePathname();const home=duongDanKhongGian(area);const config=KHONG_GIAN[area];
  return <><Link href="/bang-dieu-khien" className="bang-thuong-hieu" onClick={onNavigate}><span><Sprout size={26}/></span><div>NutriNest<small>ƯƠM MẦM KHỎE MẠNH</small></div></Link>
    <p className="bang-nhan-nhom">{config.name}</p><nav aria-label="Điều hướng chức năng"><Link href={home} className={pathname===home?'dang-chon':''} aria-current={pathname===home?'page':undefined} onClick={onNavigate}><LayoutDashboard size={18}/>Tổng quan</Link>
    {Object.entries(config.sections).map(([slug,title])=>{const path=`${home}/${slug}`;return <Link href={path} key={slug} className={pathname===path?'dang-chon':''} aria-current={pathname===path?'page':undefined} onClick={onNavigate}><span className="bang-cham"/>{title}<ChevronRight size={14}/></Link>;})}</nav>
    <div className="bang-loi-nhac"><Sprout size={23}/><strong>Chăm từng bữa nhỏ.</strong><p>Cùng nhà trường và gia đình chăm sóc những mầm xanh.</p></div>
    <nav className="bang-lien-ket-phu" aria-label="Điều hướng tài khoản"><Link href="/bang-dieu-khien/tai-khoan" onClick={onNavigate}><UserRound size={17}/>Hồ sơ cá nhân</Link><Link href="/" onClick={onNavigate}><ExternalLink size={17}/>Kiểm tra kết nối</Link></nav>
  </>;
}
