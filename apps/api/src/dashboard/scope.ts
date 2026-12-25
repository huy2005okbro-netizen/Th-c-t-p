import type { Account } from '../auth/auth.types';
import type { Prisma } from '../generated/prisma/client';
import type { Area } from './dashboard.config';
import { AuthError } from '../auth/auth.error';

export const missing = () => new AuthError(404, 'NOT_FOUND', 'Không tìm thấy dữ liệu trong phạm vi được phép.');
export const today = () => new Date(`${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })}T00:00:00.000Z`);

export function school(account: Account) { return account.schoolId ? { schoolId: account.schoolId } : {}; }
export function requireSchool(account: Account) {
  if (!account.schoolId) throw new AuthError(403, 'SCHOOL_REQUIRED', 'Tài khoản chưa được liên kết với trường.');
  return account.schoolId;
}

export function classes(area: Area, account: Account): Prisma.ClassroomWhereInput {
  if (area === 'giao-vien') return { isActive:true, schoolId: requireSchool(account), teachers: { some: { teacherId: account.id, schoolId: requireSchool(account) } } };
  if (area === 'phu-huynh') return { isActive:true, schoolId: requireSchool(account), enrollments: { some: { ...currentEnrollment(), child: children(area, account) } } };
  return school(account);
}

export function currentEnrollment(date = today()): Prisma.EnrollmentWhereInput {
  return { startsOn: { lte: date }, OR: [{ endsOn: null }, { endsOn: { gte: date } }] };
}

export function children(area: Area, account: Account): Prisma.ChildWhereInput {
  if (area === 'giao-vien') return { isActive:true, schoolId: requireSchool(account), enrollments: { some: { ...currentEnrollment(), classroom: classes(area, account) } } };
  if (area === 'phu-huynh') return { isActive:true, schoolId: requireSchool(account), guardians: { some: { guardianId: account.id, schoolId: requireSchool(account), verifiedAt: { not: null }, guardian: { isActive: true, verifiedAt: { not: null } } } } };
  return school(account);
}
