'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calculator, Pencil } from 'lucide-react';
import { chiSo, duongChat, MauNguyenLieu, type DinhDuong, type NguyenLieu } from './mau-nguyen-lieu';
import type { DanhSachNguyenLieu } from './bang-nguyen-lieu';
import '../tre-em/ho-so.css';
import './nguyen-lieu.css';

export type DuLieuChiTiet = Omit<DanhSachNguyenLieu, 'rows'> & {
  rows: { fields: NguyenLieu; values: string[]; id: string;
    nutrition: { grams: string; perGram: DinhDuong; amount: DinhDuong } }[];
};
const format = (value: string | null, unit = '') =>
  value === null ? 'Chưa có dữ liệu' : value.replace('.', ',') + (unit ? ' ' + unit : '');

export function ChiTietNguyenLieu({ data, path }: { data: DuLieuChiTiet; path: string }) {
  const { fields, nutrition, values } = data.rows[0];
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [grams, setGrams] = useState(format(nutrition.grams));
  const [pending, start] = useTransition();
  const router = useRouter();
  const weight = grams.trim().replace(',', '.');
  const valid = /^\d{1,13}(\.\d{1,3})?$/.test(weight);
  const changed = weight !== nutrition.grams;
  const missing = chiSo.some(k => fields[k] === null);
  return <section className="nl-chi-tiet">
    <Link href={path} className="nl-ve"><ArrowLeft size={16}/>Danh mục nguyên liệu</Link>
    <div className="bang-tieu-de hs-dau">
      <div><p>DINH DƯỠNG NGUYÊN LIỆU</p><h1>{fields.name}</h1></div>
      <button className="bang-nut-sua" onClick={() => { setMessage(''); setEditing(true); }}>
        <Pencil size={16}/>Sửa nguyên liệu
      </button>
    </div>
    {message && <p role="status" className="bang-da-luu">{message}</p>}
    <div className="nl-bo-cuc">
      <section className="nl-the">
        <h2>Giá trị dinh dưỡng</h2>
        <p>Nhập khối lượng phần ăn được sau sơ chế. Các giá trị gốc tính trên 100 g.</p>
        <form className="nl-tinh" onSubmit={event => {
          event.preventDefault();
          if (!valid || pending || !changed) return;
          start(() => router.replace(path+'/'+fields.id+'?grams='+weight, { scroll: false }));
        }}>
          <label htmlFor="nl-grams">Khối lượng phần ăn được (g)</label>
          <div>
            <input id="nl-grams" name="grams" autoComplete="off" inputMode="decimal" value={grams}
              onChange={e => setGrams(e.target.value)} aria-invalid={!valid} aria-describedby={valid ? undefined : 'nl-loi'} />
            <button className="bang-nut-sua" disabled={!valid || pending}><Calculator size={16}/>{pending ? 'Đang tính…' : 'Tính'}</button>
          </div>
          {!valid && <small id="nl-loi" role="alert">Nhập số gram không âm, tối đa 13 chữ số phần nguyên và 3 chữ số thập phân.</small>}
        </form>
        <div className="nl-ket-qua" aria-live="polite" aria-busy={pending}>
          <table aria-label="Dinh dưỡng theo khối lượng">
            <thead><tr><th scope="col">Chỉ số</th><th scope="col">100 g</th><th scope="col">1 g</th>
              <th scope="col">{changed ? 'Lượng dùng' : format(nutrition.grams, 'g')}</th></tr></thead>
            <tbody>{chiSo.map(key => {
              const [label, unit] = duongChat[key];
              return <tr key={key}>
                <th scope="row">{label}</th>
                <td>{format(fields[key], unit)}</td>
                <td>{format(nutrition.perGram[key], unit)}</td>
                <td>{changed ? '—' : format(nutrition.amount[key], unit)}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {missing && <p>Chỉ số chưa có dữ liệu sẽ được để trống khi tính tổng công thức.</p>}
        <p>Kết quả dùng để tham khảo. Chưa đánh giá mức đáp ứng mục tiêu dinh dưỡng của trường.</p>
      </section>
      <aside className="nl-the">
        <h2>Thông tin nguyên liệu</h2>
        <dl>
          <dt>Nhóm</dt><dd>{fields.category || 'Chưa có dữ liệu'}</dd>
          <dt>Đơn vị chuẩn</dt><dd>{fields.standardUnit}</dd>
          <dt>Hệ số phần ăn được</dt><dd>{format(fields.edibleRatio)}</dd>
          <dt>Chất gây dị ứng đã biết</dt><dd>{values[5]}</dd>
          <dt>Nguồn dữ liệu</dt><dd>{fields.nutritionSource || 'Chưa có dữ liệu'}</dd>
          <dt>Ngày cập nhật dinh dưỡng</dt><dd>{fields.updated}</dd>
        </dl>
      </aside>
    </div>
    {editing && <MauNguyenLieu data={data} row={fields} close={result => {
      setEditing(false);
      setMessage(result ?? '');
    }}/>}
  </section>;
}
