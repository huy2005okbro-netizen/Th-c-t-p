'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Calculator, Inbox, Info, Pencil, Plus, Search } from 'lucide-react';
import { MauNguyenLieu, type NguyenLieu } from './mau-nguyen-lieu';
import '../tre-em/ho-so.css';
import './nguyen-lieu.css';

export type DanhSachNguyenLieu = {
  rows: { id: string; values: string[]; fields?: NguyenLieu }[];
  categories: string[];
  options?: { id: string; name: string }[];
  units?: string[];
  readOnly: boolean;
  total: number;
  page: number;
  pageSize: number;
  note: string;
};

const hienSo = (value: string) => value.replace('.', ',');

export function BangNguyenLieu({ data, path, canEdit, filters }: {
  data: DanhSachNguyenLieu; path: string; canEdit: boolean; filters: Record<string, string>;
}) {
  const [dialog, setDialog] = useState<{ row?: NguyenLieu } | null>(null);
  const [message, setMessage] = useState('');
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const href = (page: number) => path + '?' + new URLSearchParams({ ...filters, page: String(page) });
  function open(row?: NguyenLieu) {
    setMessage('');
    setDialog({ row });
  }

  return <>
    <div className="bang-tieu-de hs-dau">
      <div><p>{canEdit ? 'NHÂN VIÊN DINH DƯỠNG' : 'NHÂN VIÊN NHÀ BẾP'}</p><h1>Nguyên liệu</h1></div>
      {canEdit && <button className="bang-nut-sua" onClick={() => open()}><Plus size={17}/>Thêm nguyên liệu</button>}
    </div>
    <div className="bang-ghi-chu"><Info size={17}/><p>{data.note}</p>
      <span>{canEdit ? 'Quản lý danh mục' : 'Chế độ xem'}</span>
    </div>
    <form action={path} method="get" className="bang-bo-loc hs-loc nl-loc">
      <label><Search size={17}/><span className="sr-only">Từ khóa tìm kiếm</span>
        <input name="q" maxLength={100} defaultValue={filters.q} placeholder="Tìm theo tên nguyên liệu…"/></label>
      <select name="category" aria-label="Lọc theo nhóm" defaultValue={filters.category}>
        <option value="">Tất cả nhóm</option>
        {data.categories.map(c => <option key={c}>{c}</option>)}
      </select>
      {canEdit && <select name="status" aria-label="Lọc trạng thái" defaultValue={filters.status}>
        <option value="">Mọi trạng thái</option><option value="active">Đang sử dụng</option><option value="inactive">Đã ngừng</option>
      </select>}
      <button>Tìm kiếm</button><Link href={path}>Bỏ bộ lọc</Link>
    </form>
    {message && <p className="bang-da-luu" role="status">{message}</p>}
    <section className="bang-du-lieu nl-bang" aria-label="Nguyên liệu">
      {data.rows.length ? <>
        <p className="bang-huong-dan-cuon">Vuốt ngang để xem các cột còn lại.</p>
        <div className="bang-cuon">
          <table>
            <thead><tr>
              <th scope="col">Nguyên liệu</th><th scope="col">Nhóm</th><th scope="col">Đơn vị</th>
              <th scope="col">Hệ số ăn được</th><th scope="col">Chất gây dị ứng</th>
              {canEdit && <><th scope="col">Dinh dưỡng / 100 g</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></>}
            </tr></thead>
            <tbody>{data.rows.map(({ id, values, fields }) => {
              const [code, name, category, unit, ratio, allergy, energy] = values;
              return <tr key={id}>
                <td><strong>{name}</strong><small>{code}</small></td>
                <td>{category}</td><td>{unit}</td><td>{hienSo(ratio)}</td><td>{allergy}</td>
                {canEdit && fields && <>
                  <td><details>
                    <summary>{fields.energyKcal === null ? 'Chưa có dữ liệu' : hienSo(energy) + ' kcal'}</summary>
                    {['Đạm (g)', 'Béo (g)', 'Bột đường (g)', 'Chất xơ (g)', 'Canxi (mg)', 'Sắt (mg)'].map((title, i) =>
                      <div key={title}>{title} · {hienSo(values[7+i])}</div>)}
                    <div>Nguồn · {fields.nutritionSource || 'Chưa có dữ liệu'}</div>
                    <div>Cập nhật · {fields.updated}</div>
                  </details></td>
                  <td><span className={fields.isActive ? 'hs-hieu-luc' : 'hs-ngung'}>{values[13]}</span></td>
                  <td><div className="hs-nut">
                    <Link className="nl-xem" href={path+'/'+id}><Calculator size={15}/>Chi tiết</Link>
                    <button onClick={() => open(fields)}><Pencil size={14}/>Sửa</button>
                  </div></td>
                </>}
              </tr>;
            })}</tbody>
          </table>
        </div>
      </> : <div className="bang-trong"><Inbox size={32}/><h2>Chưa có dữ liệu phù hợp</h2>
        <p>Thử tìm bằng tên khác hoặc bỏ bộ lọc.</p></div>}
      <div className="bang-phan-trang">
        <span>{data.total} nguyên liệu · Trang {data.page}/{pages}</span>
        <nav aria-label="Phân trang">{data.page > 1 && <Link href={href(data.page-1)}>Trang trước</Link>}
          {data.page < pages && <Link href={href(data.page+1)}>Trang sau</Link>}</nav>
      </div>
    </section>
    {canEdit && dialog && <MauNguyenLieu data={data} row={dialog.row} close={result => {
      setDialog(null);
      setMessage(result ?? '');
    }}/>}
  </>;
}
