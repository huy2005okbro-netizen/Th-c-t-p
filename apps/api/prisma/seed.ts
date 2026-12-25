import 'dotenv/config';
import { appendFileSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, RoleCode, AgeGroup } from '../src/generated/prisma/client';
import { seedSpecification } from './seed-spec';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Thiếu DATABASE_URL; cấu hình apps/api/.env trước khi seed.');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 5000 }), log: [] });
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const fixtureId = (value: number) => `10000000-0000-4000-8000-${String(value).padStart(12, '0')}`;

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Dữ liệu mẫu chỉ dành cho phát triển và kiểm thử; seed từ chối NODE_ENV=production.');
  }
  // Không khôi phục phân công, liên kết hay dị ứng mẫu sau khi quản trị viên sửa hồ sơ.
  const managed = await prisma.auditLog.findFirst({ where: {
    school: { code: 'NN-DEMO' }, entityType: { in: ['lop-hoc','tre-em','phu-huynh','lien-ket','di-ung'] },
  }, select: { id: true } });
  if (managed) {
    console.log('Trường mẫu đã có thay đổi hồ sơ. Bỏ qua seed để giữ nguyên dữ liệu và quyền hiện tại.');
    return;
  }
  let password = process.env.SEED_DEMO_PASSWORD;
  if (!password) {
    password = randomBytes(24).toString('base64url');
    appendFileSync('.env', `\n# Mật khẩu tài khoản mẫu; chỉ lưu trên máy.\nSEED_DEMO_PASSWORD=${password}\n`, { encoding: 'utf8' });
    console.log('Đã tạo mật khẩu mẫu ngẫu nhiên trong apps/api/.env; không hiển thị trong log.');
  }

  await prisma.$transaction(async (tx) => {
    const roles: { code: RoleCode; name: string; description: string; email: string }[] = [
      { code: 'SYSTEM_ADMIN', name: 'Quản trị hệ thống', description: 'Quản lý hệ thống, trường và danh mục dùng chung.', email: 'quantri@nutrinest.test' },
      { code: 'SCHOOL_ADMIN', name: 'Ban giám hiệu', description: 'Quản lý trường, duyệt thực đơn và xem báo cáo.', email: 'bangiamhieu@nutrinest.test' },
      { code: 'NUTRITIONIST', name: 'Chuyên viên dinh dưỡng', description: 'Quản lý dinh dưỡng, công thức và lập thực đơn.', email: 'dinhduong@nutrinest.test' },
      { code: 'KITCHEN_STAFF', name: 'Nhân viên bếp', description: 'Theo dõi chế biến, nhà cung cấp và nhập–xuất thực phẩm.', email: 'nhanvienbep@nutrinest.test' },
      { code: 'TEACHER', name: 'Giáo viên', description: 'Theo dõi trẻ, điểm danh, bữa ăn và tăng trưởng.', email: 'giaovien@nutrinest.test' },
      { code: 'PARENT', name: 'Phụ huynh', description: 'Theo dõi thông tin của trẻ được liên kết và gửi phản hồi.', email: 'phuhuynh@nutrinest.test' },
    ];
    const school = await tx.school.upsert({ where: { code: 'NN-DEMO' }, update: {}, create: { code: 'NN-DEMO', name: 'Trường Mầm non NutriNest — dữ liệu mẫu', address: 'Địa chỉ minh họa, không phải trường thực tế' } });
    const users = new Map<RoleCode, string>();
    for (const role of roles) {
      const salt = randomBytes(16).toString('hex');
      const passwordHash = `scrypt$${salt}$${scryptSync(password!, salt, 64).toString('hex')}`;
      await tx.role.upsert({ where: { code: role.code }, update: {}, create: { code: role.code, name: role.name, description: role.description } });
      const user = await tx.user.upsert({
        where: { email: role.email }, update: {},
        create: { email: role.email, username: role.email.split('@')[0], fullName: `Tài khoản mẫu — ${role.name}`, passwordHash, schoolId: role.code === 'SYSTEM_ADMIN' ? null : school.id },
      });
      users.set(role.code, user.id);
      await tx.userRole.upsert({ where: { userId_roleCode: { userId: user.id, roleCode: role.code } }, update: {}, create: { userId: user.id, roleCode: role.code } });
    }
    const userId = (role: RoleCode) => users.get(role)!;
    const year = await tx.academicYear.upsert({
      where: { schoolId_name: { schoolId: school.id, name: '2026–2027' } }, update: {},
      create: { schoolId: school.id, name: '2026–2027', startsOn: day('2026-09-01'), endsOn: day('2027-05-31') },
    });
    const groups: { ageGroup: AgeGroup; code: string; name: string }[] = [
      { ageGroup: 'NURSERY', code: 'NT', name: 'Nhà trẻ' },
      { ageGroup: 'KINDERGARTEN_3_4', code: 'MAM', name: 'Lớp Mầm' },
      { ageGroup: 'KINDERGARTEN_4_5', code: 'CHOI', name: 'Lớp Chồi' },
      { ageGroup: 'KINDERGARTEN_5_6', code: 'LA', name: 'Lớp Lá' },
    ];
    let classroomId = '';
    for (const group of groups) {
      const classroom = await tx.classroom.upsert({
        where: { schoolId_academicYearId_code: { schoolId: school.id, academicYearId: year.id, code: group.code } }, update: {},
        create: { schoolId: school.id, academicYearId: year.id, code: group.code, name: `${group.name} — mẫu`, ageGroup: group.ageGroup, capacity: 30 },
      });
      if (group.code === 'CHOI') {
        classroomId = classroom.id;
        await tx.classroomTeacher.upsert({ where: { classroomId_teacherId: { classroomId, teacherId: userId('TEACHER') } }, update: {}, create: { classroomId, teacherId: userId('TEACHER'), schoolId: school.id, isLead: true } });
      }
      await tx.nutritionStandard.upsert({
        where: { code: `DEMO-${group.code}-2026` }, update: {},
        create: { code: `DEMO-${group.code}-2026`, name: `Ngưỡng minh họa — ${group.name}`, ageGroup: group.ageGroup, effectiveFrom: day('2026-09-01'), energyMinKcal: 600, energyMaxKcal: 900, proteinMinGrams: 15, fatMinGrams: 20, carbMinGrams: 80, source: 'SỐ LIỆU GIẢ ĐỊNH CHỈ ĐỂ KIỂM THỬ; không phải khuyến nghị dinh dưỡng hoặc tiêu chuẩn y tế.' },
      });
    }

    const allergens = new Map<string, string>();
    for (const [code, name] of [['MILK', 'Sữa'], ['EGG', 'Trứng'], ['PEANUT', 'Đậu phộng']]) {
      const allergen = await tx.allergen.upsert({ where: { code }, update: {}, create: { code, name } });
      allergens.set(code, allergen.id);
    }
    const children: string[] = [];
    for (let i = 1; i <= 2; i++) {
      const child = await tx.child.upsert({
        where: { schoolId_code: { schoolId: school.id, code: `DEMO-TRE-${i}` } }, update: {},
        create: { schoolId: school.id, code: `DEMO-TRE-${i}`, fullName: `Bé mẫu ${i}`, dateOfBirth: day(`2022-0${i + 1}-15`), gender: i === 1 ? 'FEMALE' : 'MALE', medicalNotes: 'Dữ liệu giả lập phục vụ kiểm thử.' },
      });
      children.push(child.id);
      await tx.enrollment.upsert({ where: { childId_classroomId_startsOn: { childId: child.id, classroomId, startsOn: day('2026-09-01') } }, update: {}, create: { childId: child.id, classroomId, schoolId: school.id, startsOn: day('2026-09-01') } });
      await tx.guardianChild.upsert({ where: { guardianId_childId: { guardianId: userId('PARENT'), childId: child.id } }, update: {}, create: { guardianId: userId('PARENT'), childId: child.id, schoolId: school.id, relationship: 'Người giám hộ mẫu', isPrimary: true } });
      const allergenId = allergens.get(i === 1 ? 'PEANUT' : 'MILK')!;
      await tx.childAllergen.upsert({ where: { childId_allergenId: { childId: child.id, allergenId } }, update: {}, create: { childId: child.id, allergenId, severity: 'MODERATE', notes: 'Ví dụ hồ sơ dị ứng; không phải thông tin trẻ thực.' } });
      await tx.attendance.upsert({ where: { childId_attendanceDate: { childId: child.id, attendanceDate: day('2026-12-23') } }, update: {}, create: { childId: child.id, classroomId, schoolId: school.id, attendanceDate: day('2026-12-23'), status: 'PRESENT' } });
      await tx.growthRecord.upsert({ where: { childId_measuredOn: { childId: child.id, measuredOn: day('2026-12-23') } }, update: {}, create: { childId: child.id, schoolId: school.id, measuredById: userId('TEACHER'), measuredOn: day('2026-12-23'), weightKg: 16 + i, heightCm: 103 + i, notes: 'Số liệu minh họa, không dùng đánh giá sức khỏe.' } });
    }

    const ingredients = new Map<string, string>();
    const catalog = [
      { code: 'DEMO-RICE', name: 'Gạo — mẫu', energyKcal: 350, proteinGrams: 7, fatGrams: 1, carbGrams: 77 },
      { code: 'DEMO-CHICKEN', name: 'Thịt gà — mẫu', energyKcal: 160, proteinGrams: 20, fatGrams: 8, carbGrams: 0 },
      { code: 'DEMO-PUMPKIN', name: 'Bí đỏ — mẫu', energyKcal: 30, proteinGrams: 1, fatGrams: 0.1, carbGrams: 7 },
      { code: 'DEMO-CARROT', name: 'Cà rốt — mẫu', energyKcal: 40, proteinGrams: 1, fatGrams: 0.2, carbGrams: 9 },
      { code: 'DEMO-BANANA', name: 'Chuối — mẫu', energyKcal: 90, proteinGrams: 1, fatGrams: 0.3, carbGrams: 23 },
      { code: 'DEMO-MILK', name: 'Sữa — mẫu', energyKcal: 60, proteinGrams: 3, fatGrams: 3, carbGrams: 5 },
      { code: 'DEMO-OIL', name: 'Dầu ăn — mẫu', energyKcal: 900, proteinGrams: 0, fatGrams: 100, carbGrams: 0 },
    ];
    for (const data of catalog) {
      const ingredient = await tx.ingredient.upsert({ where: { code: data.code }, update: {}, create: { ...data, edibleRatio: 1 } });
      ingredients.set(data.code, ingredient.id);
    }
    await tx.ingredientAllergen.upsert({ where: { ingredientId_allergenId: { ingredientId: ingredients.get('DEMO-MILK')!, allergenId: allergens.get('MILK')! } }, update: {}, create: { ingredientId: ingredients.get('DEMO-MILK')!, allergenId: allergens.get('MILK')! } });

    const dishes = new Map<string, string>();
    const recipes = [
      { code: 'DEMO-CHAO', name: 'Cháo gà bí đỏ — mẫu', yieldGrams: 220, ingredients: [['DEMO-RICE', 30], ['DEMO-CHICKEN', 25], ['DEMO-PUMPKIN', 40], ['DEMO-OIL', 3]] as const },
      { code: 'DEMO-COM', name: 'Cơm gà rau củ — mẫu', yieldGrams: 240, ingredients: [['DEMO-RICE', 50], ['DEMO-CHICKEN', 35], ['DEMO-CARROT', 40], ['DEMO-OIL', 4]] as const },
      { code: 'DEMO-CHUOI', name: 'Chuối — suất mẫu', yieldGrams: 80, ingredients: [['DEMO-BANANA', 80]] as const },
      { code: 'DEMO-SUA', name: 'Sữa — suất mẫu', yieldGrams: 100, ingredients: [['DEMO-MILK', 100]] as const },
    ];
    for (const recipe of recipes) {
      const dish = await tx.dish.upsert({ where: { schoolId_code: { schoolId: school.id, code: recipe.code } }, update: {}, create: { schoolId: school.id, code: recipe.code, name: recipe.name, yieldGrams: recipe.yieldGrams, instructions: 'Công thức giả định để kiểm thử quan hệ dữ liệu.' } });
      dishes.set(recipe.code, dish.id);
      for (const [code, quantityGrams] of recipe.ingredients) {
        const ingredientId = ingredients.get(code)!;
        await tx.dishIngredient.upsert({ where: { dishId_ingredientId: { dishId: dish.id, ingredientId } }, update: {}, create: { dishId: dish.id, ingredientId, quantityGrams } });
      }
    }
    const menu = await tx.menu.upsert({
      where: { schoolId_serviceDate_ageGroup: { schoolId: school.id, serviceDate: day('2026-12-23'), ageGroup: 'KINDERGARTEN_4_5' } }, update: {},
      create: { schoolId: school.id, serviceDate: day('2026-12-23'), ageGroup: 'KINDERGARTEN_4_5', status: 'APPROVED', createdById: userId('NUTRITIONIST'), approvedById: userId('SCHOOL_ADMIN'), approvedAt: new Date('2026-12-22T08:00:00.000Z'), notes: 'Thực đơn giả định phục vụ kiểm thử; chưa dùng vận hành thực tế.' },
    });
    await tx.menuClassroom.upsert({ where: { menuId_classroomId: { menuId: menu.id, classroomId } }, update: {}, create: { menuId: menu.id, classroomId, schoolId: school.id, ageGroup: 'KINDERGARTEN_4_5' } });
    let lunchId = '';
    for (const [mealType, servingAt, dishCode] of [['BREAKFAST', '07:30', 'DEMO-CHAO'], ['LUNCH', '11:00', 'DEMO-COM'], ['AFTERNOON_SNACK', '14:30', 'DEMO-CHUOI']] as const) {
      const meal = await tx.menuMeal.upsert({ where: { menuId_mealType: { menuId: menu.id, mealType } }, update: {}, create: { menuId: menu.id, schoolId: school.id, mealType, servingAt } });
      const dishId = dishes.get(dishCode)!;
      await tx.menuDish.upsert({ where: { menuMealId_dishId: { menuMealId: meal.id, dishId } }, update: {}, create: { menuMealId: meal.id, dishId, schoolId: school.id, portionFactor: 1 } });
      if (mealType === 'LUNCH') lunchId = meal.id;
    }
    for (const childId of children) {
      await tx.mealRecord.upsert({ where: { childId_menuMealId: { childId, menuMealId: lunchId } }, update: {}, create: { childId, menuMealId: lunchId, schoolId: school.id, consumedPercent: 85, notes: 'Bản ghi bữa ăn mẫu.' } });
    }

    const supplier = await tx.supplier.upsert({ where: { schoolId_code: { schoolId: school.id, code: 'DEMO-NCC' } }, update: {}, create: { schoolId: school.id, code: 'DEMO-NCC', name: 'Nhà cung cấp minh họa', contactName: 'Liên hệ mẫu' } });
    const receipt = await tx.stockReceipt.upsert({ where: { schoolId_code: { schoolId: school.id, code: 'DEMO-NHAP-001' } }, update: {}, create: { schoolId: school.id, code: 'DEMO-NHAP-001', supplierId: supplier.id, receivedById: userId('KITCHEN_STAFF'), receivedAt: new Date('2026-12-22T02:00:00.000Z') } });
    const issue = await tx.stockIssue.upsert({ where: { schoolId_code: { schoolId: school.id, code: 'DEMO-XUAT-001' } }, update: {}, create: { schoolId: school.id, code: 'DEMO-XUAT-001', issuedById: userId('KITCHEN_STAFF'), menuId: menu.id, issuedAt: new Date('2026-12-23T02:00:00.000Z') } });
    for (const ingredientId of ingredients.values()) {
      let item = await tx.stockReceiptItem.findUnique({ where: { stockReceiptId_ingredientId_batchCode: { stockReceiptId: receipt.id, ingredientId, batchCode: 'DEMO-LO-001' } } });
      if (!item) item = await tx.stockReceiptItem.create({ data: { stockReceiptId: receipt.id, schoolId: school.id, ingredientId, batchCode: 'DEMO-LO-001', quantityGrams: 5000, unitPricePerKg: 30000, expiresOn: day('2027-01-15') } });
      const issueItem = await tx.stockIssueItem.findUnique({ where: { stockIssueId_receiptItemId: { stockIssueId: issue.id, receiptItemId: item.id } } });
      if (!issueItem) await tx.stockIssueItem.create({ data: { stockIssueId: issue.id, schoolId: school.id, ingredientId, receiptItemId: item.id, quantityGrams: 200 } });
    }
    if (receipt.status === 'DRAFT') await tx.stockReceipt.update({ where: { id: receipt.id }, data: { status: 'CONFIRMED', confirmedById: userId('KITCHEN_STAFF'), confirmedAt: receipt.receivedAt, revision: { increment: 1 } } });
    if (issue.status === 'DRAFT') await tx.stockIssue.update({ where: { id: issue.id }, data: { status: 'CONFIRMED', confirmedById: userId('KITCHEN_STAFF'), confirmedAt: issue.issuedAt, revision: { increment: 1 } } });
    await tx.feedback.upsert({ where: { guardianId_childId_menuId: { guardianId: userId('PARENT'), childId: children[0], menuId: menu.id } }, update: {}, create: { guardianId: userId('PARENT'), childId: children[0], menuId: menu.id, schoolId: school.id, rating: 5, comment: 'Phản hồi minh họa để kiểm thử liên kết phụ huynh và trẻ.' } });
    await tx.auditLog.upsert({ where: { id: fixtureId(1) }, update: {}, create: { id: fixtureId(1), schoolId: school.id, actorId: userId('SYSTEM_ADMIN'), action: 'SEED_DEMO', entityType: 'School', entityId: school.id, details: { demo: true, note: 'Khởi tạo dữ liệu mẫu Buổi 3; không chứa thông tin đăng nhập.' } } });
    await seedSpecification(tx, { schoolId: school.id, classroomId, menuId: menu.id, children, users });
  }, { timeout: 120000 });
  console.log('Seed thành công: 6 vai trò, 6 tài khoản mẫu và dữ liệu liên kết cho các bảng. Các bản ghi đã tồn tại được giữ nguyên.');
}

main().catch((error: unknown) => {
  console.error('Seed thất bại; giao dịch dữ liệu đã được hoàn tác. Kiểm tra môi trường phát triển, migration, kết nối và các mã dữ liệu mẫu trùng với dữ liệu hiện có. Không hiển thị thông tin đăng nhập.');
  const failure = error as { code?: string; name?: string; meta?: { modelName?: string; driverAdapterError?: { cause?: { originalCode?: string; originalMessage?: string; code?: string; message?: string } } } };
  console.error(`Mã lỗi: ${failure.code ?? failure.name ?? 'UNKNOWN'}; model: ${failure.meta?.modelName ?? 'transaction'}`);
  const cause = failure.meta?.driverAdapterError?.cause;
  if (cause) {
    let message = String(cause.originalMessage ?? cause.message ?? 'Kiểm tra ràng buộc PostgreSQL.');
    const secrets = [url, process.env.SEED_DEMO_PASSWORD].filter(Boolean) as string[];
    try { const parsed = new URL(url!); secrets.push(parsed.password, decodeURIComponent(parsed.password)); } catch { /* URL đã được che toàn bộ nếu không phân tích được. */ }
    for (const secret of secrets.filter(Boolean)) message = message.split(secret).join('[đã ẩn]');
    console.error(`PostgreSQL ${cause.originalCode ?? cause.code ?? ''}: ${message}`);
  }
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
