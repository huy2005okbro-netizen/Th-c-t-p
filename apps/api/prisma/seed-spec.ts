import { createHash } from 'node:crypto';
import { Prisma, RoleCode } from '../src/generated/prisma/client';
import { nutrientAmount, purchaseRequirement } from '../src/nutrition/portion-math';

const fixtureId = (value: number) => `20000000-0000-4000-8000-${String(value).padStart(12, '0')}`;
const day = new Date('2026-12-23T00:00:00.000Z');
const at = new Date();
const ensure = async <T>(find: () => Promise<T | null>, create: () => Promise<T>): Promise<T> => (await find()) ?? create();

export async function seedSpecification(tx: Prisma.TransactionClient, context: {
  schoolId: string; classroomId: string; menuId: string; children: string[]; users: Map<RoleCode, string>;
}) {
  const { schoolId, classroomId, menuId, children } = context;
  const user = (role: RoleCode) => context.users.get(role)!;
  const creator = { schoolId, createdById: user('NUTRITIONIST'), createdAt: at };
  const teacher = { schoolId, createdById: user('TEACHER'), createdAt: at };
  const kitchen = { schoolId, createdById: user('KITCHEN_STAFF'), createdAt: at };
  await ensure(() => tx.schoolPolicy.findUnique({ where: { schoolId_versionNo: { schoolId, versionNo: 1 } } }),
    () => tx.schoolPolicy.create({ data: { ...creator, versionNo: 1, source: 'DEMO: giờ chốt, biểu mẫu và thời hạn lưu mẫu chưa được nhà trường xác nhận.' } }));
  await ensure(() => tx.userSession.findUnique({ where: { id: fixtureId(1) } }), () => tx.userSession.create({ data: {
    id: fixtureId(1), userId: user('PARENT'), tokenHash: createHash('sha256').update('nutrinest-fixture-expired-session').digest('hex'),
    createdAt: new Date('2026-12-20T01:00:00Z'), expiresAt: new Date('2026-12-20T02:00:00Z'), revokedAt: new Date('2026-12-20T02:00:00Z'), deviceLabel: 'Phiên mẫu đã hết hạn, không dùng đăng nhập',
  } }));
  await ensure(() => tx.childDiet.findUnique({ where: { id: fixtureId(2) } }), () => tx.childDiet.create({ data: {
    id: fixtureId(2), ...creator, childId: children[0], code: 'DEMO-SUAT-RIENG', description: 'Chế độ ăn giả định để kiểm thử suất thay thế; không áp dụng thực tế.',
    status: 'CONFIRMED', effectiveFrom: day, confirmedById: user('NUTRITIONIST'), confirmedAt: at, source: 'DEMO có chủ đích, không phải hồ sơ sức khỏe thật.',
  } }));
  await ensure(() => tx.nutritionStandard.findUnique({ where: { code: 'DEMO-CHOI-LUNCH-2026' } }), () => tx.nutritionStandard.create({ data: {
    code: 'DEMO-CHOI-LUNCH-2026', name: 'Mục tiêu bữa trưa chưa cấu hình — mẫu', ageGroup: 'KINDERGARTEN_4_5',
    period: 'MEAL', mealType: 'LUNCH', effectiveFrom: day, source: 'DEMO: thiếu mục tiêu đã xác nhận; giữ NULL, không thay bằng 0.',
  } }));

  const ingredientVersions = new Map<string, { first: string; second: string }>();
  for (const ingredient of await tx.ingredient.findMany({ where: { code: { startsWith: 'DEMO-' } } })) {
    const links = await tx.ingredientAllergen.findMany({ where: { ingredientId: ingredient.id } });
    const ids: string[] = [];
    for (const versionNo of [1, 2]) {
      let version = await ensure(() => tx.ingredientVersion.findUnique({ where: { ingredientId_versionNo: { ingredientId: ingredient.id, versionNo } } }), () => tx.ingredientVersion.create({ data: {
        ingredientId: ingredient.id, versionNo, createdById: user('NUTRITIONIST'), name: ingredient.name, legacyImported: versionNo === 1,
        energyKcal: ingredient.energyKcal, proteinGrams: ingredient.proteinGrams, fatGrams: ingredient.fatGrams, carbGrams: ingredient.carbGrams,
        fiberGrams: ingredient.fiberGrams, calciumMg: ingredient.calciumMg, ironMg: ingredient.ironMg,
        edibleRatio: versionNo === 1 ? ingredient.edibleRatio : 1,
        nutritionSource: versionNo === 1 ? ingredient.nutritionSource : 'Bộ dữ liệu DEMO do seed khai báo rõ, không phải bảng thành phần dùng vận hành.',
        allergenKnowledge: versionNo === 1 ? ingredient.allergenKnowledge : 'DECLARED', assessedAt: versionNo === 1 ? null : at,
      } }));
      if (version.status === 'DRAFT') {
        for (const link of links) await tx.ingredientVersionAllergen.create({ data: { ingredientVersionId: version.id, allergenId: link.allergenId } });
        version = await tx.ingredientVersion.update({ where: { id: version.id }, data: { status: 'RELEASED', revision: { increment: 1 } } });
      }
      ids.push(version.id);
    }
    ingredientVersions.set(ingredient.id, { first: ids[0], second: ids[1] });
  }
  const dishes = new Map<string, { first: string; second: string }>();
  for (const dish of await tx.dish.findMany({ where: { schoolId, code: { startsWith: 'DEMO-' } } })) {
    const ids: string[] = [];
    for (const versionNo of [1, 2]) {
      let version = await ensure(() => tx.dishVersion.findUnique({ where: { dishId_versionNo: { dishId: dish.id, versionNo } } }), () => tx.dishVersion.create({ data: {
        ...creator, dishId: dish.id, versionNo, name: dish.name, yieldGrams: dish.yieldGrams, instructions: dish.instructions, legacyImported: versionNo === 1,
      } }));
      if (version.status === 'DRAFT') {
        for (const line of await tx.dishIngredient.findMany({ where: { dishId: dish.id } })) {
          const ingredientVersionId = ingredientVersions.get(line.ingredientId)![versionNo === 1 ? 'first' : 'second'];
          const ingredient = await tx.ingredientVersion.findUniqueOrThrow({ where: { id: ingredientVersionId } });
          await tx.dishVersionIngredient.create({ data: { schoolId, dishVersionId: version.id, ingredientId: line.ingredientId,
            ingredientVersionId, edibleGrams: ingredient.edibleRatio === null ? null : line.quantityGrams.mul(ingredient.edibleRatio), preparationNotes: 'Định lượng phần ăn được của công thức DEMO.' } });
        }
        version = await tx.dishVersion.update({ where: { id: version.id }, data: { status: 'RELEASED', revision: { increment: 1 } } });
      }
      ids.push(version.id);
    }
    dishes.set(dish.id, { first: ids[0], second: ids[1] });
  }
  let authoritativeVersion = '';
  for (const versionNo of [1, 2]) {
    let version = await ensure(() => tx.menuVersion.findUnique({ where: { menuId_versionNo: { menuId, versionNo } } }), () => tx.menuVersion.create({ data: {
      ...creator, menuId, versionNo, legacyImported: versionNo === 1, changeReason: versionNo === 1 ? 'Bản kế thừa cần rà soát.' : 'DEMO: công thức phần ăn được và phiên bản nguyên liệu được ghim rõ.',
    } }));
    if (version.status === 'DRAFT') {
      for (const oldMeal of await tx.menuMeal.findMany({ where: { menuId } })) {
        const meal = await ensure(() => tx.menuVersionMeal.findUnique({ where: { menuVersionId_mealType: { menuVersionId: version.id, mealType: oldMeal.mealType } } }),
          () => tx.menuVersionMeal.create({ data: { schoolId, menuVersionId: version.id, mealType: oldMeal.mealType, servingAt: oldMeal.servingAt, legacyMenuMealId: versionNo === 1 ? oldMeal.id : null } }));
        for (const oldDish of await tx.menuDish.findMany({ where: { menuMealId: oldMeal.id } })) {
          const dishVersionId = dishes.get(oldDish.dishId)![versionNo === 1 ? 'first' : 'second'];
          await ensure(() => tx.menuVersionDish.findUnique({ where: { menuVersionMealId_dishVersionId: { menuVersionMealId: meal.id, dishVersionId } } }),
            () => tx.menuVersionDish.create({ data: { schoolId, menuVersionMealId: meal.id, dishVersionId, portionFactor: oldDish.portionFactor } }));
        }
      }
      if (versionNo === 2) version = await tx.menuVersion.update({ where: { id: version.id }, data: {
        status: 'APPROVED', needsReview: false, approvedById: user('SCHOOL_ADMIN'), approvedAt: at, revision: { increment: 1 },
      } });
    }
    if (versionNo === 2) authoritativeVersion = version.id;
  }
  await ensure(() => tx.menuApproval.findUnique({ where: { id: fixtureId(3) } }), () => tx.menuApproval.create({ data: {
    id: fixtureId(3), ...creator, createdById: user('SCHOOL_ADMIN'), menuVersionId: authoritativeVersion, action: 'APPROVE', reason: 'Duyệt bộ dữ liệu DEMO đã khai báo; không phải xác nhận dinh dưỡng thực tế.',
  } }));
  const lunch = await tx.menuVersionMeal.findUniqueOrThrow({ where: { menuVersionId_mealType: { menuVersionId: authoritativeVersion, mealType: 'LUNCH' } } });
  const alternative = await tx.dish.findUniqueOrThrow({ where: { schoolId_code: { schoolId, code: 'DEMO-CHAO' } } });
  const special = await ensure(() => tx.specialMealAssignment.findUnique({ where: { childId_menuVersionMealId: { childId: children[0], menuVersionMealId: lunch.id } } }),
    () => tx.specialMealAssignment.create({ data: { ...creator, childId: children[0], menuVersionMealId: lunch.id, replacementDishVersionId: dishes.get(alternative.id)!.second,
      status: 'CONFIRMED', reason: 'Suất riêng DEMO.', crossContactNotes: 'Ghi nhận rà soát của nhân vật mẫu; phần mềm không tự xác nhận an toàn.', confirmedById: user('NUTRITIONIST'), confirmedAt: at } }));
  const attendanceIds: string[] = [];
  for (let index = 0; index < children.length; index++) {
    const attendance = await ensure(() => tx.mealAttendance.findUnique({ where: { childId_serviceDate_mealType: { childId: children[index], serviceDate: day, mealType: 'LUNCH' } } }),
      () => tx.mealAttendance.create({ data: { ...teacher, childId: children[index], classroomId, serviceDate: day, mealType: 'LUNCH', status: 'PRESENT', recordedAt: at } }));
    attendanceIds.push(attendance.id);
    await ensure(() => tx.attendanceRevision.findUnique({ where: { mealAttendanceId_versionNo: { mealAttendanceId: attendance.id, versionNo: 1 } } }),
      () => tx.attendanceRevision.create({ data: { ...teacher, mealAttendanceId: attendance.id, versionNo: 1, status: attendance.status, reason: 'Ghi nhận mẫu theo bữa.' } }));
  }
  const parentAccount = await tx.user.findUniqueOrThrow({ where: { id: user('PARENT') } });
  if (!parentAccount.verifiedAt) await tx.user.update({ where: { id: parentAccount.id }, data: { verifiedAt: at, updatedAt: parentAccount.updatedAt } });
  const guardianLink = await tx.guardianChild.findUniqueOrThrow({ where: { guardianId_childId: { guardianId: user('PARENT'), childId: children[1] } } });
  if (!guardianLink.verifiedAt) await tx.guardianChild.update({ where: { guardianId_childId: { guardianId: user('PARENT'), childId: children[1] } }, data: { verifiedAt: at, verifiedById: user('SYSTEM_ADMIN') } });
  await ensure(() => tx.absenceRequest.findUnique({ where: { id: fixtureId(4) } }), () => tx.absenceRequest.create({ data: {
    id: fixtureId(4), schoolId, createdById: user('PARENT'), guardianId: user('PARENT'), childId: children[1], serviceDate: new Date('2026-12-24T00:00:00Z'), mealType: 'BREAKFAST', reason: 'Yêu cầu nghỉ DEMO đang chờ, chưa giảm suất.',
  } }));
  const count = await ensure(() => tx.mealCount.findUnique({ where: { classroomId_serviceDate_mealType: { classroomId, serviceDate: day, mealType: 'LUNCH' } } }),
    () => tx.mealCount.create({ data: { ...teacher, classroomId, serviceDate: day, mealType: 'LUNCH' } }));
  let countVersion = await ensure(() => tx.mealCountVersion.findUnique({ where: { mealCountId_versionNo: { mealCountId: count.id, versionNo: 1 } } }),
    () => tx.mealCountVersion.create({ data: { ...teacher, mealCountId: count.id, menuVersionMealId: lunch.id, versionNo: 1, regularCount: 1, specialCount: 1, idempotencyKey: 'DEMO-CHOT-SUAT-001' } }));
  if (countVersion.status === 'DRAFT') {
    for (let index = 0; index < children.length; index++) await tx.mealCountItem.create({ data: { schoolId, mealCountVersionId: countVersion.id, childId: children[index], specialMealAssignmentId: index === 0 ? special.id : null } });
    countVersion = await tx.mealCountVersion.update({ where: { id: countVersion.id }, data: { status: 'CONFIRMED', lockedById: user('TEACHER'), lockedAt: at, revision: { increment: 1 } } });
  }
  const calculation = await ensure(() => tx.portionCalculation.findUnique({ where: { mealCountVersionId_versionNo: { mealCountVersionId: countVersion.id, versionNo: 1 } } }),
    () => tx.portionCalculation.create({ data: { ...creator, mealCountVersionId: countVersion.id, menuVersionMealId: lunch.id, versionNo: 1, isComplete: false } }));
  const rice = await tx.ingredient.findUniqueOrThrow({ where: { code: 'DEMO-RICE' } });
  const riceVersion = ingredientVersions.get(rice.id)!.second;
  const mealDishes = await tx.menuVersionDish.findMany({ where: { menuVersionMealId: lunch.id } });
  const recipeGroups = [
    ...mealDishes.map((dish) => ({ dishVersionId: dish.dishVersionId, groupKey: 'REGULAR', specialMealAssignmentId: null })),
    { dishVersionId: special.replacementDishVersionId!, groupKey: `SPECIAL:${special.id}`, specialMealAssignmentId: special.id },
  ];
  for (const group of recipeGroups) {
    for (const line of await tx.dishVersionIngredient.findMany({ where: { dishVersionId: group.dishVersionId } })) {
      const ingredient = await tx.ingredientVersion.findUniqueOrThrow({ where: { id: line.ingredientVersionId } });
      await ensure(() => tx.portionCalculationItem.findUnique({ where: { portionCalculationId_ingredientVersionId_groupKey: { portionCalculationId: calculation.id, ingredientVersionId: ingredient.id, groupKey: group.groupKey } } }),
        () => tx.portionCalculationItem.create({ data: { schoolId, portionCalculationId: calculation.id, ingredientVersionId: ingredient.id, groupKey: group.groupKey,
          specialMealAssignmentId: group.specialMealAssignmentId, servings: 1, edibleGrams: line.edibleGrams, purchaseGrams: purchaseRequirement(line.edibleGrams, ingredient.edibleRatio),
          energyKcal: nutrientAmount(line.edibleGrams, ingredient.energyKcal), proteinGrams: nutrientAmount(line.edibleGrams, ingredient.proteinGrams),
          fatGrams: nutrientAmount(line.edibleGrams, ingredient.fatGrams), carbGrams: nutrientAmount(line.edibleGrams, ingredient.carbGrams),
          missingData: ['Giá chưa được xác nhận'], unitPricePerKg: null, estimatedCost: null } }));
    }
  }
  for (let index = 0; index < children.length; index++) {
    const consumption = await ensure(() => tx.mealConsumption.findUnique({ where: { childId_menuVersionMealId: { childId: children[index], menuVersionMealId: lunch.id } } }),
      () => tx.mealConsumption.create({ data: { ...teacher, childId: children[index], menuVersionMealId: lunch.id, mealAttendanceId: attendanceIds[index], status: 'PARTIAL', notes: 'Quan sát DEMO, không có thông tin trẻ khác.', sharedWithParent: true, recordedAt: at } }));
    await ensure(() => tx.mealConsumptionRevision.findUnique({ where: { mealConsumptionId_versionNo: { mealConsumptionId: consumption.id, versionNo: 1 } } }),
      () => tx.mealConsumptionRevision.create({ data: { ...teacher, mealConsumptionId: consumption.id, versionNo: 1, status: consumption.status, notes: consumption.notes } }));
  }
  const shopping = await ensure(() => tx.shoppingList.findUnique({ where: { schoolId_code: { schoolId, code: 'DEMO-DI-CHO-001' } } }),
    () => tx.shoppingList.create({ data: { ...creator, code: 'DEMO-DI-CHO-001', portionCalculationId: calculation.id, versionNo: 1 } }));
  const supplier = await tx.supplier.findUniqueOrThrow({ where: { schoolId_code: { schoolId, code: 'DEMO-NCC' } } });
  const riceRows = await tx.portionCalculationItem.findMany({ where: { portionCalculationId: calculation.id, ingredientVersionId: riceVersion } });
  if (riceRows.some((row) => row.purchaseGrams === null)) throw new Error('Định lượng DEMO còn thiếu; không tự thay bằng 0.');
  const requiredRice = riceRows.reduce((sum, row) => sum.plus(row.purchaseGrams!), new Prisma.Decimal(0));
  const balance = await tx.$queryRaw<{ balance: Prisma.Decimal }[]>`SELECT COALESCE(SUM(inventory_balance(b.id)),0) AS balance FROM stock_receipt_items b WHERE b.ingredient_id=${rice.id}::uuid AND b.school_id=${schoolId}::uuid AND b.expires_on>=${day}::date`;
  const availableRice = balance[0].balance;
  await ensure(() => tx.shoppingListItem.findUnique({ where: { shoppingListId_ingredientVersionId: { shoppingListId: shopping.id, ingredientVersionId: riceVersion } } }),
    () => tx.shoppingListItem.create({ data: { schoolId, shoppingListId: shopping.id, ingredientVersionId: riceVersion, supplierId: supplier.id, requiredGrams: requiredRice, availableGrams: availableRice,
      purchaseGrams: Prisma.Decimal.max(0, requiredRice.minus(availableRice)), estimatedUnitPricePerKg: null, priceSource: 'Giá đang thiếu; đây là dòng dự trù nháp, không làm tăng tồn.' } }));
  const originalIssue = await tx.stockIssue.findUniqueOrThrow({ where: { schoolId_code: { schoolId, code: 'DEMO-XUAT-001' } } });
  const issueLine = await tx.stockIssueItem.findFirstOrThrow({ where: { stockIssueId: originalIssue.id, ingredientId: rice.id } });
  await ensure(() => tx.inventoryReservation.findUnique({ where: { receiptItemId_mealCountVersionId: { receiptItemId: issueLine.receiptItemId, mealCountVersionId: countVersion.id } } }),
    () => tx.inventoryReservation.create({ data: { ...kitchen, receiptItemId: issueLine.receiptItemId, ingredientId: rice.id, mealCountVersionId: countVersion.id, quantityGrams: 50, status: 'RELEASED', releasedAt: at } }));
  let returned = await ensure(() => tx.stockReturn.findUnique({ where: { schoolId_code: { schoolId, code: 'DEMO-TRA-001' } } }),
    () => tx.stockReturn.create({ data: { ...kitchen, code: 'DEMO-TRA-001', originalIssueId: originalIssue.id, returnedAt: at, reason: 'Trả 20 g trong bộ dữ liệu DEMO.', idempotencyKey: 'DEMO-TRA-001' } }));
  if (returned.status === 'DRAFT') {
    await tx.stockReturnItem.create({ data: { schoolId, stockReturnId: returned.id, sourceIssueItemId: issueLine.id, ingredientId: rice.id, quantityGrams: 20 } });
    returned = await tx.stockReturn.update({ where: { id: returned.id }, data: { status: 'CONFIRMED', confirmedById: user('KITCHEN_STAFF'), confirmedAt: at, revision: { increment: 1 } } });
  }
  let waste = await ensure(() => tx.stockAdjustment.findUnique({ where: { schoolId_code: { schoolId, code: 'DEMO-HAO-HUT-001' } } }),
    () => tx.stockAdjustment.create({ data: { ...kitchen, code: 'DEMO-HAO-HUT-001', kind: 'WASTE', occurredAt: at, reason: 'Hao hụt 10 g đã nằm trong lượng xuất DEMO.', idempotencyKey: 'DEMO-HAO-HUT-001' } }));
  if (waste.status === 'DRAFT') {
    await tx.stockAdjustmentItem.create({ data: { schoolId, stockAdjustmentId: waste.id, receiptItemId: issueLine.receiptItemId, sourceIssueItemId: issueLine.id, ingredientId: rice.id, quantityGrams: 10 } });
    waste = await tx.stockAdjustment.update({ where: { id: waste.id }, data: { status: 'CONFIRMED', confirmedById: user('KITCHEN_STAFF'), confirmedAt: at, revision: { increment: 1 } } });
  }
  const production = await ensure(() => tx.kitchenProduction.findUnique({ where: { mealCountVersionId: countVersion.id } }),
    () => tx.kitchenProduction.create({ data: { ...kitchen, mealCountVersionId: countVersion.id, status: 'PLANNED', changeNotes: 'Ví dụ kế hoạch; chưa tự xác nhận hoàn thành chế biến.' } }));
  await ensure(() => tx.kitchenUsage.findUnique({ where: { kitchenProductionId_sourceIssueItemId: { kitchenProductionId: production.id, sourceIssueItemId: issueLine.id } } }),
    () => tx.kitchenUsage.create({ data: { ...kitchen, kitchenProductionId: production.id, sourceIssueItemId: issueLine.id, ingredientId: rice.id, usedGrams: 170, returnedGrams: 20, wasteGrams: 10, notes: '170+20+10=200 g của dòng xuất mẫu; không tự phát sinh bút toán kho lần hai.' } }));
  await ensure(() => tx.foodInspection.findUnique({ where: { schoolId_code: { schoolId, code: 'DEMO-KIEM-THUC-001' } } }),
    () => tx.foodInspection.create({ data: { ...kitchen, code: 'DEMO-KIEM-THUC-001', menuVersionMealId: lunch.id, stage: 'BEFORE_SERVING', result: 'INCOMPLETE', formData: { demo: true, templateConfirmed: false }, notes: 'Chưa có mẫu biểu được trường xác nhận; không tự đánh dấu an toàn.' } }));
  const mainDish = await tx.dish.findUniqueOrThrow({ where: { schoolId_code: { schoolId, code: 'DEMO-COM' } } });
  await ensure(() => tx.foodSample.findUnique({ where: { schoolId_code: { schoolId, code: 'DEMO-LUU-MAU-001' } } }),
    () => tx.foodSample.create({ data: { ...kitchen, code: 'DEMO-LUU-MAU-001', menuVersionMealId: lunch.id, dishVersionId: dishes.get(mainDish.id)!.second, quantityGrams: 50,
      location: 'Vị trí giả định để kiểm thử', storedAt: at, plannedDisposalAt: null, notes: 'Lượng mẫu chỉ minh họa; thời hạn chưa xác nhận, không tự hủy mẫu.' } }));
  const notification = await ensure(() => tx.notification.findUnique({ where: { eventKey: 'DEMO-THONG-BAO-001' } }),
    () => tx.notification.create({ data: { ...teacher, kind: 'MEAL_COUNT_CHANGED', title: 'Đã chốt suất mẫu', message: 'Có bản chốt mới. Mở chi tiết sau khi kiểm tra quyền.', entityType: 'MealCountVersion', entityId: countVersion.id, eventKey: 'DEMO-THONG-BAO-001' } }));
  await ensure(() => tx.notificationRecipient.findUnique({ where: { notificationId_userId: { notificationId: notification.id, userId: user('KITCHEN_STAFF') } } }),
    () => tx.notificationRecipient.create({ data: { schoolId, notificationId: notification.id, userId: user('KITCHEN_STAFF'), deliveredAt: at } }));
  await ensure(() => tx.idempotencyRequest.findUnique({ where: { userId_route_requestKey: { userId: user('TEACHER'), route: '/api/meal-counts/confirm', requestKey: 'DEMO-CHOT-SUAT-001' } } }),
    () => tx.idempotencyRequest.create({ data: { userId: user('TEACHER'), route: '/api/meal-counts/confirm', requestKey: 'DEMO-CHOT-SUAT-001', requestHash: createHash('sha256').update('demo-confirm-one').digest('hex'), status: 'COMPLETED', resultId: countVersion.id, expiresAt: new Date('2027-01-01T00:00:00Z') } }));
}
