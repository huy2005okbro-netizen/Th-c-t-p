import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthError } from '../auth/auth.error';
import type { Account } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { type BrowseQuery, day, text } from './dashboard.config';
import { ingredientInput, invalid, nutrients, units, uuid } from './ingredient-input';
import { missing, requireSchool } from './scope';
import { nutrientAmount } from '../nutrition/portion-math';

const latest = { orderBy: { versionNo: 'desc' }, take: 1, select: { versionNo: true } } as const;
const allergens = { select: { allergen: { select: { id: true, name: true } } }, orderBy: { allergen: { name: 'asc' } } } as const;
const stale = () => new AuthError(409, 'STALE_INGREDIENT', 'Nguyên liệu đã thay đổi. Hãy tải lại danh sách trước khi sửa.');

@Injectable()
export class IngredientsService {
  constructor(private readonly db: PrismaService) {}

  async list(query: BrowseQuery, raw: Record<string, unknown>, kitchen: boolean) {
    const { id, grams } = raw;
    if (id !== undefined && (typeof id !== 'string' || !uuid.test(id))) throw missing();
    if (grams !== undefined && (typeof grams !== 'string' || !/^\d{1,13}([.,]\d{1,3})?$/.test(grams))) {
      throw invalid('grams', 'Nhập số gram không âm, tối đa 13 chữ số phần nguyên và 3 chữ số thập phân.');
    }
    const weight = grams?.replace(',', '.');
    const category = raw.category ?? '';
    const status = raw.status ?? '';
    if (typeof category !== 'string' || category.length > 100 || typeof status !== 'string' ||
        !['', 'active', 'inactive'].includes(status) || (kitchen && status === 'inactive')) {
      throw new AuthError(400, 'INVALID_FILTER', 'Nhóm hoặc trạng thái không hợp lệ.');
    }
    const scope = kitchen ? { isActive: true } : {};
    const where: Prisma.IngredientWhereInput = {
      id,
      ...scope, ...(status ? { isActive: status === 'active' } : {}),
      category: category || undefined,
      name: query.q ? { contains: query.q.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } : undefined,
    };
    const pageSize = 20;
    const [total, rows, groups, options] = await Promise.all([
      this.db.ingredient.count({ where }),
      this.db.ingredient.findMany({
        where, skip: (query.page - 1) * pageSize, take: pageSize, orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true, code: true, name: true, category: true, standardUnit: true, edibleRatio: true,
          allergens, allergenKnowledge: true, isActive: !kitchen, nutritionSource: !kitchen, nutritionUpdatedAt: !kitchen,
          energyKcal: !kitchen, proteinGrams: !kitchen, fatGrams: !kitchen, carbGrams: !kitchen,
          fiberGrams: !kitchen, calciumMg: !kitchen, ironMg: !kitchen,
          ingredientVersion_ingredient_links: kitchen ? false : latest,
        },
      }),
      this.db.ingredient.findMany({ where: { ...scope, category: { not: null } }, distinct: ['category'],
        select: { category: true }, orderBy: { category: 'asc' } }),
      kitchen ? [] : this.db.allergen.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    ]);
    const columns = ['Mã', 'Nguyên liệu', 'Nhóm', 'Đơn vị', 'Hệ số ăn được', 'Chất gây dị ứng'];
    if (!kitchen) columns.push('Năng lượng (kcal)', 'Đạm (g)', 'Béo (g)', 'Bột đường (g)', 'Chất xơ (g)', 'Canxi (mg)', 'Sắt (mg)', 'Trạng thái');
    return {
      title: 'Nguyên liệu', page: query.page, pageSize, total, readOnly: kitchen, columns,
      categories: groups.map(g => g.category).filter(Boolean),
      ...(!kitchen && { units, options }),
      note: kitchen ? 'Chỉ hiển thị nguyên liệu đang sử dụng. Kiểm tra dị ứng theo công thức được duyệt trước khi chế biến.'
        : 'Các giá trị dinh dưỡng tính trên 100 g phần ăn được. Để trống nếu chưa có dữ liệu.',
      rows: rows.map(row => {
        const allergy = row.allergens.map(a => a.allergen.name).join(', ') || 'Chưa có dữ liệu';
        const values = [row.code, row.name, text(row.category), row.standardUnit, text(row.edibleRatio), allergy];
        if (kitchen) return { id: row.id, values };
        const { allergens, ingredientVersion_ingredient_links: versions, nutritionUpdatedAt, ...fields } = row;
        const versionNo = versions[0]?.versionNo ?? 0;
        const calculate = (amount: string) => Object.fromEntries(nutrients.map(key =>
          [key, nutrientAmount(amount, row[key])?.toFixed() ?? null]));
        values.push(...nutrients.map(key => text(row[key])), row.isActive ? 'Đang sử dụng' : 'Đã ngừng');
        return { id: row.id, values, action: { kind: 'ingredient' as const, revision: versionNo },
          ...(weight !== undefined && { nutrition: { grams: weight, perGram: calculate('1'), amount: calculate(weight) } }),
          fields: { ...fields, versionNo, updated: day(nutritionUpdatedAt), allergenIds: allergens.map(a => a.allergen.id) } };
      }),
    };
  }

  async save(account: Account, operation: string, body: unknown) {
    const schoolId = requireSchool(account);
    const id = operation === 'them' ? null : operation;
    if (id !== null && !uuid.test(id)) throw missing();
    const { content, category, standardUnit, allergenIds, isActive, versionNo } = ingredientInput(body, id !== null);
    return this.db.$transaction(async tx => {
      // Schema chỉ có khóa duy nhất cho mã. Tuần tự hóa các lần ghi cùng tên trên mọi tiến trình API.
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(lower(${content.name})))`;
      if (id) await tx.$queryRaw`SELECT id FROM ingredients WHERE id = ${id}::uuid FOR UPDATE`;
      const old = id ? await tx.ingredient.findUnique({
        where: { id }, include: { allergens, ingredientVersion_ingredient_links: latest },
      }) : null;
      if (id && !old) throw missing();
      const previous = old?.ingredientVersion_ingredient_links[0]?.versionNo ?? 0;
      if (old && previous !== versionNo) throw stale();
      const duplicate = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM ingredients WHERE lower(normalize(trim(regexp_replace(name, '[[:space:]]+', ' ', 'g')))) = lower(${content.name})
        AND id IS DISTINCT FROM ${id}::uuid LIMIT 1`;
      if (duplicate.length) throw invalid('name', 'Tên nguyên liệu đã tồn tại.', 409);
      if (allergenIds.length && await tx.allergen.count({ where: { id: { in: allergenIds } } }) !== allergenIds.length) {
        throw invalid('allergenIds', 'Chất gây dị ứng đã chọn không tồn tại.');
      }
      const same = old && old.allergens.map(a => a.allergen.id).sort().join() === allergenIds.join();
      const allergenKnowledge = same ? old.allergenKnowledge : allergenIds.length ? 'DECLARED' : 'UNKNOWN';
      const hasNutrition = content.nutritionSource || nutrients.some(k => content[k] !== null);
      const unchanged = old && old.nutritionSource === content.nutritionSource &&
        nutrients.every(k => String(old[k]) === String(content[k]));
      const nutritionUpdatedAt = unchanged ? old.nutritionUpdatedAt : hasNutrition ? new Date() : null;
      const data = { ...content, category, standardUnit, isActive, nutritionUpdatedAt, allergenKnowledge } as const;
      const item = old ? await tx.ingredient.update({ where: { id: old.id }, data })
        : await tx.ingredient.create({ data: { ...data, code: 'NL-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase() } });
      const ingredientId = item.id;
      if (!same) {
        await tx.ingredientAllergen.deleteMany({ where: { ingredientId } });
        if (allergenIds.length) await tx.ingredientAllergen.createMany({ data: allergenIds.map(allergenId => ({ ingredientId, allergenId })) });
      }
      // Trigger chỉ cho phép gắn dị ứng lúc bản chụp còn là DRAFT.
      const version = await tx.ingredientVersion.create({ data: {
        ...content, allergenKnowledge, ingredientId, versionNo: previous + 1, createdById: account.id, assessedAt: nutritionUpdatedAt,
        ingredientVersionAllergen_ingredientVersion_links: { create: allergenIds.map(allergenId => ({ allergenId })) },
      } });
      await tx.ingredientVersion.update({ where: { id: version.id }, data: { status: 'RELEASED', revision: { increment: 1 } } });
      await tx.auditLog.create({ data: { schoolId, actorId: account.id, entityId: ingredientId,
        entityType: 'nguyen-lieu', action: old ? 'UPDATE' : 'CREATE' } });
      return { id: ingredientId, versionNo: version.versionNo };
    });
  }
}
