import { AuthError } from '../auth/auth.error';
import type { Account } from '../auth/auth.types';
import type { Prisma } from '../generated/prisma/client';
import { missing } from '../dashboard/scope';

export type Tx = Prisma.TransactionClient;
export const invalid = (message = 'Dữ liệu hồ sơ không hợp lệ.') => new AuthError(400,'INVALID_PROFILE',message);
export const conflict = (message = 'Dữ liệu đã thay đổi. Vui lòng tải lại danh sách.') => new AuthError(409,'PROFILE_CONFLICT',message);
export const kinds = ['lop-hoc','tre-em','phu-huynh','lien-ket','di-ung'];
export const levels = { MILD:'Nhẹ', MODERATE:'Trung bình', SEVERE:'Nặng' };
export const parentRole = { some: { roleCode:'PARENT' as const } };
export const iso = (date: Date) => date.toISOString().slice(0,10);

export function input(body: unknown, allowed: string[]) {
  if (!body || typeof body!=='object' || Array.isArray(body)) throw invalid();
  for (const [key,value] of Object.entries(body)) {
    if (!allowed.includes(key) || typeof value!=='string' || value.includes('\0')) throw invalid();
  }
  return body as Record<string,string>;
}
export function field(value: string|undefined, max: number, name: string, optional=false) {
  const v=value?.trim()??'';
  if ((!optional && !v) || v.length>max) throw invalid(name+' không hợp lệ (tối đa '+max+' ký tự).');
  return v;
}
export function id(value: string) {
  if (!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value)) throw invalid('Vui lòng chọn đúng bản ghi.');
  return value.toLowerCase();
}
export function choice<T extends string>(value:string, choices:readonly T[]):T {
  if (!choices.includes(value as T)) throw invalid('Giá trị đã chọn không hợp lệ.');
  return value as T;
}
export function date(value:string) {
  const d=new Date(value+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+d) || iso(d)!==value || d.getUTCFullYear()<1900) throw invalid('Ngày không hợp lệ.');
  return d;
}
export function code(value:string) {
  const result=field(value,30,'Mã').toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9._-]{0,29}$/.test(result)) throw invalid('Mã chỉ gồm chữ cái không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.');
  return result;
}
export async function schoolFor(tx:Tx,account:Account,selected?:string) {
  if (selected && account.schoolId && selected!==account.schoolId) throw missing();
  const schools=await tx.school.findMany({ where:{isActive:true,id:account.schoolId??undefined},select:{id:true,name:true},orderBy:{name:'asc'} });
  const schoolId=selected?id(selected):schools[0]?.id;
  if (!schools.some(s=>s.id===schoolId)) throw missing();
  return {schools,schoolId};
}
