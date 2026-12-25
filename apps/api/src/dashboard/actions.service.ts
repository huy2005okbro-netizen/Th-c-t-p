import { Injectable } from '@nestjs/common';
import { AuthError } from '../auth/auth.error';
import type { Account } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { children, classes, currentEnrollment, missing, requireSchool } from './scope';

const invalid = () => new AuthError(400, 'INVALID_INPUT', 'Kiểm tra mã bản ghi, phiên bản, lựa chọn và lý do (tối đa 500 ký tự).');
const conflict = (message = 'Bản ghi đã thay đổi. Vui lòng tải lại trang.') => new AuthError(409, 'CONFLICT', message);

function parse<T extends string>(id: string, body: unknown, choices: readonly T[]) {
  if (!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id) || !body || typeof body !== 'object' || Array.isArray(body)) throw invalid();
  const { revision, value, reason } = body as Record<string, unknown>;
  if (Object.keys(body).some(key => !['revision','value','reason'].includes(key)) ||
    typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1 || revision > 2147483646 ||
    typeof value !== 'string' || !choices.includes(value as T) ||
    (reason !== undefined && (typeof reason !== 'string' || reason.length > 500 || reason.includes('\0')))) throw invalid();
  const note = typeof reason === 'string' ? reason.trim() : '';
  if (value !== 'APPROVE' && !note) throw invalid();
  return { revision, value: value as T, reason: note || null };
}

@Injectable()
export class ActionsService {
  constructor(private readonly db: PrismaService) {}

  private async save(run: (tx: Prisma.TransactionClient) => Promise<void>) {
    try {
      await this.db.$transaction(run, { isolationLevel: 'Serializable' });
      return { saved: true };
    } catch (error) {
      if (error instanceof AuthError) throw error;
      // Các trigger PostgreSQL kiểm tra lại định lượng, dị ứng và phiên bản ngay khi ghi.
      const e = error as { code?: string; meta?: { driverAdapterError?: { cause?: { originalCode?: string } } } };
      const code = e.meta?.driverAdapterError?.cause?.originalCode ?? e.code;
      if (['23514','P2004'].includes(code ?? '')) throw conflict('Không thể lưu. Hãy kiểm tra cảnh báo, định lượng và điều kiện của bản ghi.');
      if (['P2034','P2002','40001','23505'].includes(code ?? '')) throw conflict();
      throw error;
    }
  }

  review(id: string, body: unknown, account: Account) {
    const schoolId = requireSchool(account);
    const { value: action, revision, reason } = parse(id, body, ['APPROVE','RETURN'] as const);
    const approve = action === 'APPROVE';
    return this.save(async tx => {
      const where = { id, schoolId };
      const version = await tx.menuVersion.findFirst({ where, select: {
        status: true, revision: true, createdById: true, needsReview: true,
        menuVersionMeal_menuVersion_links: { select: { _count: { select: {
          specialMealAssignment_meal_links: { where: { status: 'PENDING' } },
        } } } },
      } });
      if (!version) throw missing();
      if (version.status !== 'PENDING_APPROVAL' || version.revision !== revision) throw conflict();
      if (approve && version.createdById === account.id) throw new AuthError(403, 'SELF_APPROVAL', 'Người lập không được tự duyệt thực đơn.');
      if (approve && (!version.createdById || version.needsReview ||
        version.menuVersionMeal_menuVersion_links.some(meal => meal._count.specialMealAssignment_meal_links))) {
        throw conflict('Cần xác minh người lập và xử lý hết cảnh báo trước khi duyệt.');
      }
      const result = await tx.menuVersion.updateMany({
        where: { ...where, revision, status: 'PENDING_APPROVAL' },
        data: { revision: { increment: 1 }, status: approve ? 'APPROVED' : 'NEEDS_CHANGES',
          approvedById: approve ? account.id : null, approvedAt: approve ? new Date() : null,
          returnReason: approve ? null : reason },
      });
      if (result.count !== 1) throw conflict();
      await tx.menuApproval.create({ data: { schoolId, createdById: account.id, menuVersionId: id, action, reason } });
      await tx.auditLog.create({ data: { schoolId, actorId: account.id, entityType: 'MenuVersion', entityId: id, action } });
    });
  }

  private async checkEnrollment(tx: Prisma.TransactionClient, account: Account, record: {
    childId: string; classroomId: string; serviceDate: Date;
  }) {
    const { childId, classroomId, serviceDate } = record;
    const match = await tx.enrollment.findFirst({ where: {
      schoolId: requireSchool(account), childId, classroomId, classroom: classes('giao-vien', account),
      AND: [currentEnrollment(), currentEnrollment(serviceDate)],
    }, select: { id: true } });
    if (!match) throw missing();
  }

  attendance(id: string, body: unknown, account: Account) {
    const schoolId = requireSchool(account);
    const { revision, value: status, reason } = parse(id, body, ['PRESENT','ABSENT','EXCUSED'] as const);
    return this.save(async tx => {
      const where = { id, schoolId, classroom: classes('giao-vien',account), child: children('giao-vien',account) };
      const row = await tx.mealAttendance.findFirst({ where, select: {
        revision: true, status: true, childId: true, classroomId: true, serviceDate: true, mealType: true,
        _count: { select: { mealConsumption_attendance_links: true } },
      } });
      if (!row) throw missing();
      await this.checkEnrollment(tx, account, row);
      if (row.revision !== revision) throw conflict();
      if (row.status === status) throw invalid();
      const { classroomId, serviceDate, mealType } = row;
      if (row._count.mealConsumption_attendance_links || await tx.mealCountVersion.count({
        where: { schoolId, status: 'CONFIRMED', mealCount: { classroomId, serviceDate, mealType } },
      })) throw conflict('Bữa đã chốt suất hoặc đã ghi mức ăn. Không thể sửa trực tiếp điểm danh.');
      const result = await tx.mealAttendance.updateMany({ where: { ...where, revision },
        data: { revision: { increment: 1 }, status, recordedAt: new Date(), changeReason: reason } });
      if (result.count !== 1) throw conflict();
      await tx.attendanceRevision.create({ data: { schoolId, createdById: account.id, mealAttendanceId: id,
        versionNo: revision + 1, previousStatus: row.status, status, reason } });
      await tx.auditLog.create({ data: { schoolId, actorId: account.id, entityType: 'MealAttendance', entityId: id, action: 'UPDATE' } });
    });
  }

  consumption(id: string, body: unknown, account: Account) {
    const schoolId = requireSchool(account);
    const { revision, value: status, reason } = parse(id, body, ['FINISHED','PARTIAL','SKIPPED'] as const);
    return this.save(async tx => {
      const where = { id, schoolId, child: children('giao-vien',account), attendance: { classroom: classes('giao-vien',account) } };
      const row = await tx.mealConsumption.findFirst({ where, select: {
        revision: true, status: true, notes: true,
        attendance: { select: { childId: true, classroomId: true, serviceDate: true, status: true } },
      } });
      if (!row) throw missing();
      await this.checkEnrollment(tx, account, row.attendance);
      if (row.revision !== revision) throw conflict();
      if (row.attendance.status !== 'PRESENT') throw conflict('Chỉ ghi mức ăn khi trẻ có mặt.');
      if (row.status === status) throw invalid();
      const result = await tx.mealConsumption.updateMany({ where: { ...where, revision },
        data: { revision: { increment: 1 }, status, recordedAt: new Date() } });
      if (result.count !== 1) throw conflict();
      await tx.mealConsumptionRevision.create({ data: { schoolId, createdById: account.id, mealConsumptionId: id,
        versionNo: revision + 1, status, notes: row.notes, changeReason: reason } });
      await tx.auditLog.create({ data: { schoolId, actorId: account.id, entityType: 'MealConsumption', entityId: id, action: 'UPDATE' } });
    });
  }
}
