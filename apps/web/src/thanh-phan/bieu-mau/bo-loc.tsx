import Link from 'next/link';
import { Search } from 'lucide-react';
import type { BoLoc } from '@/tien-ich/api';

export function BoLocDanhSach({path,filters}:{path:string;filters:BoLoc}){
  return <form className="bang-bo-loc" method="get" action={path}>
    <label htmlFor="tu-khoa"><Search size={17}/><span className="sr-only">Từ khóa tìm kiếm</span><input id="tu-khoa" name="q" defaultValue={filters.q??''} maxLength={100} placeholder="Tìm trong danh sách hiện tại…" /></label>
    {filters.childId&&<input type="hidden" name="childId" value={filters.childId}/>}{filters.classroomId&&<input type="hidden" name="classroomId" value={filters.classroomId}/>}
    <button type="submit">Tìm kiếm</button>{Object.values(filters).some(Boolean)&&<Link href={path}>Bỏ bộ lọc</Link>}
  </form>;
}
