'use client';

import { useState } from 'react';
import { SuaBanGhi } from '@/thanh-phan/bieu-mau/sua-ban-ghi';
import Link from 'next/link';
import { Inbox } from 'lucide-react';
import type { BangDuLieu, BoLoc } from '@/tien-ich/api';

export function BangDuLieuChung({data,path,filters}:{data:BangDuLieu;path:string;filters:BoLoc}){
  const [message,setMessage] = useState('');
  const pages=Math.max(1,Math.ceil(data.total/data.pageSize));
  const href=(page:number)=>{const query=new URLSearchParams();for(const [key,value]of Object.entries(filters))if(value)query.set(key,value);query.set('page',String(page));return `${path}?${query}`;};
  return <section className="bang-du-lieu" aria-label={data.title}>
    {message && <p className="bang-da-luu" role="status">{message}</p>}
    <p className="bang-huong-dan-cuon">Vuốt ngang để xem đầy đủ các cột.</p>
    {data.rows.length ? <div className="bang-cuon">
      <table>
        <caption className="sr-only">{data.title} — dữ liệu trong phạm vi được phép</caption>
        <thead><tr>
          {data.columns.map(column=><th key={column} scope="col">{column}</th>)}
          {!data.readOnly && <th scope="col">Thao tác</th>}
        </tr></thead>
        <tbody>{data.rows.map(row=><tr key={row.id}>
          {row.values.map((value,index)=><td key={index}>{value}</td>)}
          {!data.readOnly && <td>{row.action && <SuaBanGhi id={row.id} action={row.action}
            summary={row.values.map((item,i)=>data.columns[i]+': '+item).join(' · ')} onSaved={setMessage}/>}</td>}
        </tr>)}</tbody>
      </table>
    </div> : <div className="bang-trong"><Inbox size={34}/><h2>Chưa có dữ liệu phù hợp</h2><p>Không có bản ghi trong phạm vi được phép hoặc theo bộ lọc hiện tại.</p></div>}
    <div className="bang-phan-trang"><span>{data.total.toLocaleString('vi-VN')} bản ghi · Trang {data.page}/{pages}</span><nav aria-label="Phân trang">{data.page>1&&<Link href={href(data.page-1)}>Trang trước</Link>}{data.page<pages&&<Link href={href(data.page+1)}>Trang sau</Link>}</nav></div>
  </section>;
}
