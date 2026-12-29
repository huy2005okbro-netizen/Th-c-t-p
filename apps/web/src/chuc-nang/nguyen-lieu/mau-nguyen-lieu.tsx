'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { X } from 'lucide-react';
import { luuNguyenLieu } from '@/chuc-nang/xac-thuc/ghi-theo-quyen';
import type { DanhSachNguyenLieu } from './bang-nguyen-lieu';

export const duongChat = {
  energyKcal: ['Năng lượng', 'kcal'], proteinGrams: ['Đạm (protein)', 'g'], fatGrams: ['Chất béo (lipid)', 'g'],
  carbGrams: ['Bột đường (glucid)', 'g'], fiberGrams: ['Chất xơ', 'g'], calciumMg: ['Canxi', 'mg'], ironMg: ['Sắt', 'mg'],
};
export const chiSo = Object.keys(duongChat) as (keyof typeof duongChat)[];
export type DinhDuong = Record<keyof typeof duongChat, string | null>;
export type NguyenLieu = DinhDuong & {
  edibleRatio: string | null;
  id: string; name: string; category: string | null; standardUnit: string; nutritionSource: string | null;
  allergenIds: string[]; isActive: boolean; updated: string; versionNo: number;
};

export function MauNguyenLieu({ data, row, close }: {
  data: DanhSachNguyenLieu; row?: NguyenLieu; close: (result?: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const title = row ? 'Sửa nguyên liệu' : 'Thêm nguyên liệu';
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (Object.keys(errors).length) ref.current?.querySelector<HTMLElement>('[aria-invalid="true"],[role="alert"]')?.focus();
  }, [errors]);
  const error = (key: string) => errors[key] && <small id={'loi-'+key} role="alert" tabIndex={-1}>{errors[key]}</small>;
  const props = (name: string) => ({
    name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? 'loi-'+name : undefined,
  });
  function decimal(key: keyof DinhDuong | 'edibleRatio', label: string) {
    return <label key={key}>{label}
      <input {...props(key)} inputMode="decimal" defaultValue={row?.[key]?.replace('.', ',') ?? ''}
        placeholder={key === 'edibleRatio' ? 'Ví dụ 0,8' : 'Chưa có dữ liệu'}/>
      {error(key)}
    </label>;
  }
  function save(form: HTMLFormElement) {
    if (pending) return;
    const fields = new FormData(form);
    const values = Object.fromEntries(fields) as Record<string, string>;
    const invalid: Record<string, string> = {};
    if (!values.name.trim()) invalid.name = 'Nhập tên nguyên liệu.';
    if (!values.category.trim()) invalid.category = 'Nhập hoặc chọn nhóm nguyên liệu.';
    if (!values.standardUnit) invalid.standardUnit = 'Chọn đơn vị chuẩn.';
    for (const key of [...chiSo, 'edibleRatio']) {
      const number = values[key].trim().replace(',', '.');
      if (!number) continue;
      if (!/^\d+(\.\d+)?$/.test(number)) invalid[key] = 'Nhập số không âm.';
      else if (key === 'edibleRatio' && !(Number(number) > 0 && Number(number) <= 1)) {
        invalid[key] = 'Hệ số phải lớn hơn 0 và không vượt quá 1.';
      }
    }
    setErrors(invalid);
    if (Object.keys(invalid).length) return;
    start(async () => {
      const result = await luuNguyenLieu(row?.id ?? null, {
        ...values, ...(row && { versionNo: row.versionNo }), isActive: fields.has('isActive'),
        allergenIds: fields.getAll('allergenIds'),
      });
      if (result) setErrors({ [result.field]: result.message });
      else close(title + ' thành công. ' + values.name.trim());
    });
  }

  return <dialog ref={ref} className="bang-hop-thoai hs-dialog nl-dialog" aria-labelledby="nl-title"
    onCancel={event => { event.preventDefault(); if (!pending) close(); }}>
    <form noValidate onSubmit={event => { event.preventDefault(); save(event.currentTarget); }}>
      <header><h2 id="nl-title">{title}</h2>
        <button type="button" aria-label="Đóng" disabled={pending} onClick={() => close()}><X size={20}/></button>
      </header>
      <fieldset className="nl-grid" disabled={pending}>
        <label className="hs-rong">Tên nguyên liệu *
          <input {...props('name')} required maxLength={150} defaultValue={row?.name}/>{error('name')}</label>
        <label>Nhóm nguyên liệu *
          <input {...props('category')} list="nl-nhom" required maxLength={100} defaultValue={row?.category ?? ''} placeholder="Nhập hoặc chọn nhóm"/>
          <datalist id="nl-nhom">{data.categories.map(c => <option key={c} value={c}/>)}</datalist>
          {error('category')}</label>
        <label>Đơn vị chuẩn *
          <select {...props('standardUnit')} required defaultValue={row?.standardUnit ?? ''}>
            <option value="">Chọn đơn vị</option>
            {data.units?.map(unit => <option key={unit}>{unit}</option>)}
          </select>{error('standardUnit')}</label>
        {decimal('edibleRatio', 'Hệ số phần ăn được (0 < hệ số ≤ 1)')}
        <label className="hs-check"><input type="checkbox" name="isActive" defaultChecked={row?.isActive ?? true}/>Đang sử dụng</label>
        <fieldset className="hs-rong nl-di-ung">
          <legend>Chất gây dị ứng đã biết</legend>
          {data.options?.map(a => <label className="hs-check" key={a.id}>
            <input type="checkbox" name="allergenIds" value={a.id} defaultChecked={row?.allergenIds.includes(a.id)}/>{a.name}
          </label>)}
          <small className="hs-rong">Nếu chưa có thông tin, hãy để trống. Điều này không xác nhận nguyên liệu an toàn với trẻ dị ứng.</small>
          {error('allergenIds')}
        </fieldset>
        <h3 className="hs-rong">Dinh dưỡng trên 100 g phần ăn được</h3>
        {chiSo.map(k => decimal(k, duongChat[k][0] + ' (' + duongChat[k][1] + ')'))}
        <label>Nguồn dữ liệu
          <input {...props('nutritionSource')} maxLength={500} defaultValue={row?.nutritionSource ?? ''}/>{error('nutritionSource')}</label>
        <small className="hs-rong">* Bắt buộc. Ngày cập nhật dinh dưỡng được ghi tự động khi thay đổi dữ liệu.</small>
      </fieldset>
      {error('form')}
      <footer>
        <button type="button" disabled={pending} onClick={() => close()}>Hủy</button>
        <button className="bang-nut-sua" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu nguyên liệu'}</button>
      </footer>
    </form>
  </dialog>;
}
