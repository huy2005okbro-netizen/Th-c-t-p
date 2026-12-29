import { Prisma } from '../generated/prisma/client';

type Amount = Prisma.Decimal | string | number | null;
const decimal = (value: Exclude<Amount, null>) => new Prisma.Decimal(value);
function nonnegative(value: Prisma.Decimal) {
  if (!value.isFinite() || value.isNegative()) throw new RangeError('Định lượng phải là số không âm.');
  return value;
}

export function edibleRequirement(gramsPerServing: Amount, servings: number): Prisma.Decimal | null {
  if (!Number.isSafeInteger(servings) || servings < 0) throw new RangeError('Số suất phải là số nguyên không âm.');
  return gramsPerServing === null ? null : nonnegative(decimal(gramsPerServing)).mul(servings);
}

export function purchaseRequirement(edibleGrams: Amount, edibleRatio: Amount): Prisma.Decimal | null {
  if (edibleGrams === null || edibleRatio === null) return null;
  const ratio = decimal(edibleRatio);
  if (!ratio.isFinite() || ratio.lte(0) || ratio.gt(1)) throw new RangeError('Hệ số phần ăn được phải lớn hơn 0 và không quá 1.');
  return nonnegative(decimal(edibleGrams)).div(ratio);
}

export function nutrientAmount(edibleGrams: Amount, per100Grams: Amount): Prisma.Decimal | null {
  if (edibleGrams === null || per100Grams === null) return null;
  return nonnegative(decimal(edibleGrams)).mul(nonnegative(decimal(per100Grams))).div(100);
}

export const macroKeys = ['energyKcal', 'proteinGrams', 'fatGrams', 'carbGrams'] as const;
type MacroValues = Record<typeof macroKeys[number], Amount>;
type RecipeLine = { edibleGrams: Amount; ingredientVersion: MacroValues };

// Mỗi chỉ số được cộng độc lập. Không dùng tổng một phần khi một dòng thiếu dữ liệu.
export function recipeNutrition(lines: RecipeLine[]) {
  return macroKeys.map(key => {
    if (!lines.length) return null;
    let total = decimal(0);
    for (const { edibleGrams, ingredientVersion } of lines) {
      const amount = nutrientAmount(edibleGrams, ingredientVersion[key]);
      if (amount === null) return null;
      total = total.plus(amount);
    }
    return total;
  });
}

export function shoppingRequirement(requiredGrams: Amount, availableGrams: Amount): Prisma.Decimal | null {
  if (requiredGrams === null || availableGrams === null) return null;
  const difference = nonnegative(decimal(requiredGrams)).sub(nonnegative(decimal(availableGrams)));
  return Prisma.Decimal.max(0, difference);
}

export function estimatedCost(purchaseGrams: Amount, pricePerKg: Amount): Prisma.Decimal | null {
  if (purchaseGrams === null || pricePerKg === null) return null;
  return nonnegative(decimal(purchaseGrams)).mul(nonnegative(decimal(pricePerKg))).div(1000);
}

export function costPerServing(totalCost: Amount, servings: number): Prisma.Decimal | null {
  if (!Number.isSafeInteger(servings) || servings < 0) throw new RangeError('Số suất không hợp lệ.');
  if (totalCost === null || servings === 0) return null;
  return nonnegative(decimal(totalCost)).div(servings);
}
