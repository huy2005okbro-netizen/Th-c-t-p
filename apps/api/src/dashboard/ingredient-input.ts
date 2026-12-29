import { AuthError } from '../auth/auth.error';
import { Prisma } from '../generated/prisma/client';

export const units = ['g', 'kg', 'ml', 'l', 'quả', 'cái', 'hộp', 'gói', 'chai', 'bó', 'củ'];
export const nutrients = ['energyKcal', 'proteinGrams', 'fatGrams', 'carbGrams', 'fiberGrams', 'calciumMg', 'ironMg'] as const;
const allowed = ['name', 'category', 'standardUnit', ...nutrients, 'edibleRatio', 'nutritionSource', 'allergenIds', 'isActive'];
export const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
export const invalid = (field: string, message: string, status = 400) =>
  new AuthError(status, 'INGREDIENT_' + field, message);

export function ingredientInput(body: unknown, editing: boolean) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw invalid('form', 'Dữ liệu không hợp lệ.');
  const data = body as Record<string, unknown>;
  if (Object.keys(data).some(k => !allowed.includes(k) && !(editing && k === 'versionNo'))) {
    throw invalid('form', 'Biểu mẫu chứa trường không được hỗ trợ.');
  }
  if (editing && (!Number.isSafeInteger(data.versionNo) || Number(data.versionNo) < 0 || allowed.some(k => !Object.hasOwn(data, k)))) {
    throw invalid('form', 'Thiếu dữ liệu hoặc phiên bản cần sửa. Vui lòng tải lại danh sách.');
  }
  function field(key: string, title: string, max: number, optional = false) {
    const raw = data[key] ?? '';
    if (typeof raw !== 'string' || raw.includes('\0')) throw invalid(key, title + ' không hợp lệ.');
    const value = raw.normalize('NFC').trim().replace(/\s+/gu, ' ');
    if (!optional && !value) throw invalid(key, 'Vui lòng nhập ' + title.toLocaleLowerCase('vi') + '.');
    if (value.length > max) throw invalid(key, title + ' tối đa ' + max + ' ký tự.');
    return value;
  }
  function decimal(key: string, scale = 3) {
    const raw = data[key];
    if (raw == null || (typeof raw === 'string' && !raw.trim())) return null;
    const value = String(raw).trim().replace(',', '.');
    if ((typeof raw !== 'string' && typeof raw !== 'number') || !/^\d+(\.\d+)?$/.test(value)) {
      throw invalid(key, 'Vui lòng nhập số không âm.');
    }
    const number = new Prisma.Decimal(value);
    if (key === 'edibleRatio' && (number.lte(0) || number.gt(1))) {
      throw invalid(key, 'Hệ số phải lớn hơn 0 và không vượt quá 1.');
    }
    if (number.decimalPlaces() > scale || number.gte(10 ** (10 - scale))) {
      throw invalid(key, 'Tối đa ' + (10 - scale) + ' chữ số phần nguyên và ' + scale + ' chữ số thập phân.');
    }
    return number;
  }
  const name = field('name', 'Tên nguyên liệu', 150);
  const category = field('category', 'Nhóm nguyên liệu', 100);
  const standardUnit = field('standardUnit', 'Đơn vị chuẩn', 20).toLowerCase();
  if (!units.includes(standardUnit)) throw invalid('standardUnit', 'Chọn đơn vị chuẩn trong danh sách.');
  const ids = data.allergenIds === undefined ? [] : data.allergenIds;
  if (!Array.isArray(ids) || ids.some(v => typeof v !== 'string' || !uuid.test(v))) {
    throw invalid('allergenIds', 'Danh sách chất gây dị ứng không hợp lệ.');
  }
  const allergenIds = [...new Set<string>(ids.map(v => v.toLowerCase()))].sort();
  if (data.isActive !== undefined && typeof data.isActive !== 'boolean') throw invalid('isActive', 'Trạng thái không hợp lệ.');
  return {
    category, standardUnit, allergenIds, isActive: data.isActive ?? true, versionNo: data.versionNo,
    content: {
      name, nutritionSource: field('nutritionSource', 'Nguồn dữ liệu', 500, true) || null,
      energyKcal: decimal('energyKcal', 2), proteinGrams: decimal('proteinGrams'),
      fatGrams: decimal('fatGrams'), carbGrams: decimal('carbGrams'), fiberGrams: decimal('fiberGrams'),
      calciumMg: decimal('calciumMg'), ironMg: decimal('ironMg'), edibleRatio: decimal('edibleRatio', 4),
    },
  };
}
