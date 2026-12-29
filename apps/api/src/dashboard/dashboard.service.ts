import { Injectable } from '@nestjs/common';
import type { Account } from '../auth/auth.types';
import { AuthError } from '../auth/auth.error';
import { PrismaService } from '../database/prisma.service';
import { IngredientsService } from './ingredients.service';
import { recipeNutrition } from '../nutrition/portion-math';
import { Prisma } from '../generated/prisma/client';
import { AREAS, type Area, type BrowseQuery, type TableData, type RowAction, day, label, text } from './dashboard.config';

import { children, classes, currentEnrollment, missing, requireSchool, school as schoolScope, today } from './scope';
const nameSearch = (q: string) => q ? { contains: q, mode: 'insensitive' as const } : undefined;
const readNote = 'Đang xem dữ liệu đã lưu. Các thao tác tạo, sửa, xác nhận hoặc duyệt chưa được triển khai trên màn hình này.';

@Injectable()
export class DashboardService {
  constructor(private readonly db: PrismaService, private readonly ingredients: IngredientsService) {}

  private authorize(area: string, account: Account): Area {
    if (!Object.hasOwn(AREAS, area)) throw missing();
    const value = area as Area;
    if (!account.roles.some((role) => role.code === AREAS[value].role)) throw new AuthError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập không gian này.');
    if (value !== 'quan-tri') requireSchool(account);
    return value;
  }

  private query(raw: Record<string, unknown>, area: Area, section: string): BrowseQuery {
    const keys = section === 'nguyen-lieu' ? ['page','q','category','status'] : ['page','q','childId','classroomId'];
    if (section === 'nguyen-lieu' && area === 'dinh-duong') keys.push('id', 'grams');
    if (Object.keys(raw).some((key) => !keys.includes(key))) throw new AuthError(400, 'INVALID_FILTER', 'Bộ lọc không được hỗ trợ.');
    const page = Number(raw.page ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 100000 || (raw.q !== undefined && (typeof raw.q !== 'string' || raw.q.length > 100))) throw new AuthError(400, 'INVALID_FILTER', 'Trang hoặc từ khóa tìm kiếm không hợp lệ.');
    for (const key of ['childId', 'classroomId']) if (raw[key] !== undefined && (typeof raw[key] !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(raw[key] as string))) throw new AuthError(400, 'INVALID_FILTER', 'Mã trẻ hoặc mã lớp không hợp lệ.');
    const scoped = area === 'giao-vien' || area === 'phu-huynh' || (area === 'quan-tri' && ['lop-hoc','tre-em'].includes(section));
    if (!scoped && (raw.childId || raw.classroomId)) throw new AuthError(400, 'INVALID_FILTER', 'Màn hình này không hỗ trợ bộ lọc lớp hoặc trẻ.');
    if ((raw.childId && !['tre-em','con-cua-toi','diem-danh','bao-nghi','chot-suat','tinh-trang-an'].includes(section)) ||
      (raw.classroomId && !['lop-hoc','lop-cua-toi','tre-em','con-cua-toi','diem-danh','bao-nghi','chot-suat','tinh-trang-an'].includes(section))) {
      throw new AuthError(400, 'INVALID_FILTER', 'Danh mục này không hỗ trợ bộ lọc lớp hoặc trẻ đã chọn.');
    }
    return { page, q: String(raw.q ?? '').trim(), childId: raw.childId as string | undefined, classroomId: raw.classroomId as string | undefined };
  }

  private async validateScope(area: Area, account: Account, query: BrowseQuery) {
    if (query.childId && !await this.db.child.findFirst({ where: { AND: [children(area, account), { id: query.childId }] }, select: { id: true } })) throw missing();
    if (query.classroomId && !await this.db.classroom.findFirst({ where: { AND: [classes(area, account), { id: query.classroomId }] }, select: { id: true } })) throw missing();
  }

  private async page<T extends { id: string }>(title: string, columns: string[], query: BrowseQuery, count: () => Promise<number>, find: (skip: number, take: number) => Promise<T[]>, values: (row: T) => string[], note = readNote, action?: (row: T) => RowAction): Promise<TableData> {
    const pageSize = 20;
    const [total, rows] = await Promise.all([count(), find((query.page - 1) * pageSize, pageSize)]);
    return { title, columns, rows: rows.map((row) => ({ id: row.id, values: values(row), action: action?.(row) })), total, page: query.page, pageSize, readOnly: !action, note };
  }

  async overview(requested: string, account: Account) {
    const area = this.authorize(requested, account);
    const school = schoolScope(account);
    const config = AREAS[area];
    let metrics: { label: string; value: number }[];
    if (area === 'quan-tri') metrics = await Promise.all([
      this.db.user.count({ where: school }).then(value => ({ label: 'Tài khoản', value })), this.db.classroom.count({ where: school }).then(value => ({ label: 'Lớp học', value })), this.db.child.count({ where: school }).then(value => ({ label: 'Hồ sơ trẻ', value })),
    ]);
    else if (area === 'giao-vien') metrics = await Promise.all([
      this.db.classroom.count({ where: classes(area, account) }).then(value => ({ label: 'Lớp được phân công', value })), this.db.child.count({ where: children(area, account) }).then(value => ({ label: 'Trẻ thuộc lớp phụ trách', value })),
      this.db.mealAttendance.count({ where: { ...school, child: children(area, account), classroom: classes(area, account) } }).then(value => ({ label: 'Lượt điểm danh đã lưu', value })),
    ]);
    else if (area === 'phu-huynh') metrics = await Promise.all([
      this.db.child.count({ where: children(area, account) }).then(value => ({ label: 'Trẻ đã liên kết và xác minh', value })), this.db.absenceRequest.count({ where: { ...school, guardianId: account.id, guardianChild: { child: children(area, account) } } }).then(value => ({ label: 'Yêu cầu nghỉ đã gửi', value })),
      this.db.notificationRecipient.count({ where: { ...school, userId: account.id } }).then(value => ({ label: 'Thông báo dành cho bạn', value })),
    ]);
    else if (area === 'dinh-duong') metrics = await Promise.all([
      this.db.ingredient.count().then(value => ({ label: 'Nguyên liệu trong danh mục', value })), this.db.dish.count({ where: school }).then(value => ({ label: 'Món ăn', value })), this.db.menuVersion.count({ where: school }).then(value => ({ label: 'Phiên bản thực đơn', value })),
    ]);
    else if (area === 'ban-giam-hieu') metrics = await Promise.all([
      this.db.menuVersion.count({ where: { ...school, status: 'PENDING_APPROVAL' } }).then(value => ({ label: 'Thực đơn chờ duyệt', value })), this.db.menuVersion.count({ where: { ...school, needsReview: true } }).then(value => ({ label: 'Phiên bản cần rà soát', value })), this.db.menuVersion.count({ where: { ...school, status: 'PUBLISHED' } }).then(value => ({ label: 'Phiên bản đã công bố', value })),
    ]);
    else metrics = await Promise.all([
      this.db.kitchenProduction.count({ where: school }).then(value => ({ label: 'Kế hoạch chuẩn bị bữa ăn', value })), this.db.stockReceiptItem.count({ where: { ...school, receipt: { status: 'CONFIRMED' } } }).then(value => ({ label: 'Lô đã nhập kho', value })), this.db.foodSample.count({ where: { ...school, status: 'STORED' } }).then(value => ({ label: 'Mẫu đang lưu', value })),
    ]);
    return { title: config.name, metrics, modules: Object.entries(config.sections).map(([slug, title]) => ({ slug, title })), readOnly: !['giao-vien','ban-giam-hieu'].includes(area), updatedAt: new Date().toISOString() };
  }

  async browse(requested: string, section: string, raw: Record<string, unknown>, account: Account): Promise<TableData> {
    const area = this.authorize(requested, account);
    const sections: Record<string, string> = AREAS[area].sections;
    if (!Object.hasOwn(sections, section)) throw missing();
    const query = this.query(raw, area, section);
    if (section === 'nguyen-lieu') return this.ingredients.list(query, raw, area === 'nha-bep');
    await this.validateScope(area, account, query);
    const title = sections[section];
    const school = schoolScope(account);
    const search = nameSearch(query.q);
    const child: Prisma.ChildWhereInput = { AND: [children(area, account), { id: query.childId, fullName: search }, ...(query.classroomId ? [{ enrollments: { some: { ...currentEnrollment(), classroomId: query.classroomId } } }] : [])] };
    const classroom: Prisma.ClassroomWhereInput = { AND: [classes(area, account), { id: query.classroomId }] };

    if (section === 'tai-khoan') {
      const where: Prisma.UserWhereInput = { ...school, ...(query.q ? { OR: [{ fullName: search }, { email: search }, { username: search }] } : {}) };
      return this.page(title, ['Họ và tên','Email','Tên đăng nhập','Vai trò','Trạng thái'], query, () => this.db.user.count({ where }),
        (skip,take) => this.db.user.findMany({ where, skip,take, orderBy: { email: 'asc' }, select: { id:true,fullName:true,email:true,username:true,isActive:true,deactivatedAt:true,roles:{select:{role:{select:{name:true}}}} } }),
        row => [row.fullName,row.email,text(row.username),row.roles.map(item=>item.role.name).join(', '),row.isActive&&!row.deactivatedAt?'Hoạt động':'Đã khóa']);
    }
    if (section === 'lien-ket-phu-huynh-tre') {
      const where: Prisma.GuardianChildWhereInput = { ...school, ...(query.q ? {
        OR: [{ guardian: { fullName: search } }, { child: { fullName: search } }, { child: { code: search } }],
      } : {}) };
      return this.page(title, ['Phụ huynh', 'Mã trẻ', 'Họ tên trẻ', 'Quan hệ', 'Xác minh liên kết'], query,
        () => this.db.guardianChild.count({ where }),
        async (skip, take) => (await this.db.guardianChild.findMany({
          where, skip, take, orderBy: [{ childId: 'asc' }, { guardianId: 'asc' }],
          select: { guardianId: true, childId: true, relationship: true, verifiedAt: true,
            guardian: { select: { fullName: true } }, child: { select: { code: true, fullName: true } } },
        })).map(row => ({ ...row, id: row.guardianId + '/' + row.childId })),
        row => [row.guardian.fullName, row.child.code, row.child.fullName, row.relationship,
          row.verifiedAt ? day(row.verifiedAt) : 'Chưa xác minh'],
        'Tra cứu liên kết theo tên phụ huynh, tên hoặc mã trẻ. Liên kết chưa xác minh không cấp quyền xem trẻ.');
    }
    if (section === 'lop-hoc' || section === 'lop-cua-toi') {
      const where: Prisma.ClassroomWhereInput = { AND: [classroom, { name: search }] };
      if (area==='giao-vien') return this.page(title,['Mã lớp','Tên lớp','Nhóm tuổi','Trẻ đang học'],query,
        ()=>this.db.classroom.count({where}), (skip,take)=>this.db.classroom.findMany({where,skip,take,orderBy:{name:'asc'},
          select:{id:true,code:true,name:true,ageGroup:true,enrollments:{where:{...currentEnrollment(),child:{isActive:true}},orderBy:{child:{fullName:'asc'}},select:{child:{select:{fullName:true}}}}}}),
        row=>[row.code,row.name,label(row.ageGroup),row.enrollments.map(e=>e.child.fullName).join(', ')||'Chưa có trẻ'],
        'Chỉ hiển thị lớp được phân công và trẻ đang học. Quản trị viên phụ trách thông tin hồ sơ.');
      return this.page(title,['Mã lớp','Tên lớp','Nhóm tuổi','Sức chứa','Trạng thái'],query,()=>this.db.classroom.count({where}),
        (skip,take)=>this.db.classroom.findMany({where,skip,take,orderBy:{name:'asc'},select:{id:true,code:true,name:true,ageGroup:true,capacity:true,isActive:true}}),
        row=>[row.code,row.name,label(row.ageGroup),String(row.capacity),row.isActive?'Hoạt động':'Ngừng hoạt động'], readNote);
    }
    if (section === 'tre-em' || section === 'con-cua-toi') {
      return this.page(title,['Mã trẻ','Họ và tên','Ngày sinh','Giới tính','Lớp đang học'],query,()=>this.db.child.count({where:child}),
        (skip,take)=>this.db.child.findMany({where:child,skip,take,orderBy:{fullName:'asc'},select:{id:true,code:true,fullName:true,dateOfBirth:true,gender:true,enrollments:{where:currentEnrollment(),select:{classroom:{select:{name:true}}}}}}),
        row=>[row.code,row.fullName,day(row.dateOfBirth),label(row.gender),row.enrollments.map(item=>item.classroom.name).join(', ')||'Chưa có lớp hiện tại'],area==='phu-huynh'?'Chỉ hiển thị trẻ có liên kết người giám hộ đã xác minh. Không trả ghi chú y tế hoặc hồ sơ của trẻ khác.':readNote);
    }
    if (section === 'nhat-ky') {
      const where: Prisma.AuditLogWhereInput = { ...school, ...(query.q?{actor:{fullName:search}}:{}) };
      return this.page(title,['Thời điểm','Người thao tác','Thao tác','Đối tượng'],query,()=>this.db.auditLog.count({where}),
        (skip,take)=>this.db.auditLog.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,createdAt:true,action:true,entityType:true,actor:{select:{fullName:true}}}}),
        row=>[day(row.createdAt),row.actor?.fullName??'Hệ thống',label(row.action),label(row.entityType)],'Chỉ xem nhật ký đã có. Nội dung chi tiết có thể chứa thông tin riêng tư không được trả về màn hình này.');
    }
    if (section === 'mon-an') {
      const where: Prisma.DishVersionWhereInput = { ...school, name: search };
      return this.page(title, ['Món ăn','Phiên bản','Khối lượng thành phẩm (g)','Trạng thái','Công thức (phần ăn được)',
        'Năng lượng (kcal)','Đạm (g)','Chất béo (g)','Bột đường (g)'], query, () => this.db.dishVersion.count({ where }),
        (skip,take) => this.db.dishVersion.findMany({
          where, skip, take, orderBy: [{ name: 'asc' }, { versionNo: 'desc' }, { id: 'asc' }],
          select: { id: true, name: true, versionNo: true, yieldGrams: true, status: true,
            dishVersionIngredient_dishVersion_links: { select: {
              edibleGrams: true, ingredientVersion: { select: {
                name: true, energyKcal: true, proteinGrams: true, fatGrams: true, carbGrams: true,
              } },
            } },
          },
        }),
        row => {
          const lines = row.dishVersionIngredient_dishVersion_links;
          const ingredients = lines.map(i => i.ingredientVersion.name + ' (' +
            (i.edibleGrams === null ? 'chưa có định lượng' : i.edibleGrams + ' g') + ')').join(', ');
          const totals = recipeNutrition(lines).map(value => value === null ? text(null) : value.toFixed().replace('.', ','));
          return [row.name, String(row.versionNo), text(row.yieldGrams), label(row.status), ingredients || 'Chưa có công thức', ...totals];
        },
        'Tổng dinh dưỡng tính theo số gram phần ăn được trong từng phiên bản công thức. Chỉ số thiếu ở bất kỳ nguyên liệu nào sẽ không có tổng. Chưa đánh giá mức đáp ứng mục tiêu của trường.');
    }
    if (['thuc-don','duyet-thuc-don','canh-bao','thuc-don-da-duyet'].includes(section)) {
      const parent = area === 'phu-huynh';
      const kitchen = area === 'nha-bep';
      const review = section === 'duyet-thuc-don';
      const internal = !parent && !kitchen;
      const where: Prisma.MenuVersionWhereInput = {
        ...school,
        ...(review ? { status: 'PENDING_APPROVAL' as const } : {}),
        ...(section === 'canh-bao' ? { OR: [{ needsReview: true }, { status: 'NEEDS_CHANGES' as const }] } : {}),
        ...(parent ? { status: 'PUBLISHED' as const, publishedAt: { not: null }, needsReview: false,
          menu: { classrooms: { some: { classroom: classes(area,account) } } } } : {}),
        ...(kitchen ? { status: { in: ['APPROVED','PUBLISHED'] }, needsReview: false, approvedAt: { not: null }, approvedById: { not: null } } : {}),
        ...(query.q ? { menuVersionMeal_menuVersion_links: { some: {
          menuVersionDish_meal_links: { some: { dishVersion: { name: search } } },
        } } } : {}),
      };
      const note = parent ? 'Chỉ xem bản đã công bố cho lớp của trẻ có liên kết đã xác minh.'
        : kitchen ? 'Chỉ xem bản đã duyệt hoặc đã công bố, không còn yêu cầu rà soát.'
        : review ? 'Kiểm tra món và cảnh báo trước khi duyệt. Trả lại cần lý do. Duyệt xong vẫn cần công bố riêng.'
        : section === 'canh-bao' ? 'Các phiên bản cần rà soát hoặc chỉnh sửa.' : readNote;
      return this.page(title, ['Ngày phục vụ','Nhóm tuổi','Phiên bản','Trạng thái','Cần rà soát','Bữa ăn và món',
        ...(internal ? ['Suất riêng chờ xử lý','Lý do trả lại'] : [])], query,
        () => this.db.menuVersion.count({ where }),
        (skip,take) => this.db.menuVersion.findMany({ where,skip,take,
          orderBy:[{menu:{serviceDate:'desc'}},{versionNo:'desc'},{id:'asc'}],
          select: { id:true, versionNo:true, revision:true, status:true, needsReview:true, returnReason:true, createdById:true,
            menu:{select:{serviceDate:true,ageGroup:true}},
            menuVersionMeal_menuVersion_links:{orderBy:{mealType:'asc'},select:{mealType:true,
              _count:{select:{specialMealAssignment_meal_links:{where:{status:'PENDING'}}}},
              menuVersionDish_meal_links:{select:{dishVersion:{select:{name:true}}}} }} },
        }),
        row => [day(row.menu.serviceDate),label(row.menu.ageGroup),String(row.versionNo),label(row.status),row.needsReview?'Có':'Không',
          row.menuVersionMeal_menuVersion_links.map(m=>label(m.mealType)+': '+m.menuVersionDish_meal_links.map(d=>d.dishVersion.name).join(', ')).join(' · ')||'Chưa có món',
          ...(internal ? [String(row.menuVersionMeal_menuVersion_links.reduce((n,m)=>n+m._count.specialMealAssignment_meal_links,0)),row.returnReason||'—'] : [])],
        note+' Tìm kiếm theo tên món.', review ? row=>({kind:'review',revision:row.revision,
          blocked:row.createdById===account.id?'Người lập không tự duyệt.':row.needsReview||row.menuVersionMeal_menuVersion_links.some(m=>m._count.specialMealAssignment_meal_links)?'Còn cảnh báo cần xử lý.':undefined}) : undefined);
    }
    if (section === 'bao-cao') {
      const groups = await this.db.menuVersion.groupBy({by:['status'],where:school,_count:{_all:true},orderBy:{status:'asc'}});
      const filtered = groups.filter(group=>label(group.status).toLocaleLowerCase('vi').includes(query.q.toLocaleLowerCase('vi')));
      return {title,columns:['Trạng thái phiên bản thực đơn','Số phiên bản'],rows:filtered.slice((query.page-1)*20,query.page*20).map(group=>({id:group.status,values:[label(group.status),String(group._count._all)]})),total:filtered.length,page:query.page,pageSize:20,readOnly:true,note:'Báo cáo tổng hợp các phiên bản thực đơn trong trường từ database hiện có. Chưa có báo cáo tổng hợp dinh dưỡng/chi phí hoặc xuất tệp.'};
    }
    if (section === 'khau-phan' || section === 'chi-phi') {
      const where: Prisma.PortionCalculationItemWhereInput = { ...school, ingredientVersion:{name:search} };
      const cost = section === 'chi-phi';
      return this.page(title,cost?['Nguyên liệu','Số suất','Đơn giá dự kiến / kg','Chi phí dự kiến','Nguồn giá']:['Nguyên liệu','Nhóm suất','Số suất','Phần ăn được (g)','Lượng mua (g)'],query,()=>this.db.portionCalculationItem.count({where}),
        (skip,take)=>this.db.portionCalculationItem.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,ingredientVersion:{select:{name:true}},specialMealAssignmentId:true,servings:true,edibleGrams:true,purchaseGrams:true,unitPricePerKg:true,estimatedCost:true,priceSource:true}}),
        row=>cost?[row.ingredientVersion.name,String(row.servings),text(row.unitPricePerKg),text(row.estimatedCost),text(row.priceSource)]:[row.ingredientVersion.name,row.specialMealAssignmentId?'Suất riêng':'Suất thường',String(row.servings),text(row.edibleGrams),text(row.purchaseGrams)],
        cost?'Chi phí dự kiến từng dòng đã lưu, đơn vị đồng. Không thay giá thiếu bằng 0, không tự suy thành chi phí thực tế.':'Bản tính đã lưu, không tự tính lại hoặc sửa phiên bản. Khối lượng đều tính bằng gram; thông tin thiếu được giữ nguyên.');
    }
    if (section === 'du-tru') {
      const where: Prisma.ShoppingListItemWhereInput = { ...school, ingredientVersion:{name:search} };
      return this.page(title,['Phiếu','Nguyên liệu','Nhu cầu (g)','Tồn tham chiếu (g)','Lượng mua (g)','Trạng thái'],query,()=>this.db.shoppingListItem.count({where}),
        (skip,take)=>this.db.shoppingListItem.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,requiredGrams:true,availableGrams:true,purchaseGrams:true,ingredientVersion:{select:{name:true}},shoppingList:{select:{code:true,status:true}}}}),
        row=>[row.shoppingList.code,row.ingredientVersion.name,text(row.requiredGrams),text(row.availableGrams),text(row.purchaseGrams),label(row.shoppingList.status)]);
    }
    if (section === 'nha-cung-cap') {
      const where: Prisma.SupplierWhereInput = { ...school,name:search };
      return this.page(title,['Mã','Nhà cung cấp','Người liên hệ','Điện thoại','Trạng thái'],query,()=>this.db.supplier.count({where}),
        (skip,take)=>this.db.supplier.findMany({where,skip,take,orderBy:{name:'asc'},select:{id:true,code:true,name:true,contactName:true,phone:true,isActive:true}}),
        row=>[row.code,row.name,text(row.contactName),text(row.phone),row.isActive?'Hoạt động':'Ngừng hoạt động']);
    }
    if (section === 'chuan-bi-bua-an') {
      const where: Prisma.KitchenProductionWhereInput = { ...school, ...(query.q?{countVersion:{mealCount:{classroom:{name:search}}}}:{}) };
      return this.page(title,['Ngày phục vụ','Lớp','Bữa ăn','Suất thường','Suất riêng','Tiến độ'],query,()=>this.db.kitchenProduction.count({where}),
        (skip,take)=>this.db.kitchenProduction.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,status:true,countVersion:{select:{regularCount:true,specialCount:true,mealCount:{select:{serviceDate:true,mealType:true,classroom:{select:{name:true}}}}}}}}),
        row=>[day(row.countVersion.mealCount.serviceDate),row.countVersion.mealCount.classroom.name,label(row.countVersion.mealCount.mealType),String(row.countVersion.regularCount),String(row.countVersion.specialCount),label(row.status)]);
    }
    if (section === 'kho') return this.stock(title,query,account);
    if (section === 'kiem-thuc-luu-mau') return this.inspections(title,query,account);
    if (section === 'diem-danh') {
      const where: Prisma.MealAttendanceWhereInput = { ...school,child,classroom };
      return this.page(title,['Ngày','Trẻ','Lớp','Bữa ăn','Điểm danh'],query,()=>this.db.mealAttendance.count({where}),
        (skip,take)=>this.db.mealAttendance.findMany({where,skip,take,orderBy:[{serviceDate:'desc'},{id:'asc'}],select:{id:true,revision:true,serviceDate:true,mealType:true,status:true,_count:{select:{mealConsumption_attendance_links:true}},child:{select:{fullName:true}},classroom:{select:{name:true}}}}),
        row=>[day(row.serviceDate),row.child.fullName,row.classroom.name,label(row.mealType),label(row.status)],'Sửa điểm danh đã lưu trong lớp phụ trách trước khi chốt suất và ghi tình trạng ăn.',
        row=>({kind:'attendance',revision:row.revision,current:row.status,blocked:row._count.mealConsumption_attendance_links?'Đã có tình trạng ăn.':undefined}));
    }
    if (section === 'bao-nghi') {
      const where: Prisma.AbsenceRequestWhereInput = { ...school,guardianChild:{child},...(area==='phu-huynh'?{guardianId:account.id}:{}) };
      return this.page(title,['Ngày nghỉ','Trẻ','Bữa ăn','Trạng thái','Sau giờ chốt'],query,()=>this.db.absenceRequest.count({where}),
        (skip,take)=>this.db.absenceRequest.findMany({where,skip,take,orderBy:[{serviceDate:'desc'},{id:'asc'}],select:{id:true,serviceDate:true,mealType:true,status:true,afterCutoff:true,guardianChild:{select:{child:{select:{fullName:true}}}}}}),
        row=>[day(row.serviceDate),row.guardianChild.child.fullName,label(row.mealType),label(row.status),row.afterCutoff?'Có':'Không'],area==='phu-huynh'?'Chỉ xem yêu cầu do chính tài khoản gửi cho trẻ đã xác minh liên kết. Chưa có thao tác gửi hoặc hủy yêu cầu.':'Chỉ xem yêu cầu của trẻ đang thuộc lớp phụ trách. Chưa có thao tác xử lý yêu cầu.');
    }
    if (section === 'chot-suat') {
      const where: Prisma.MealCountVersionWhereInput = { ...school, mealCount:{classroom, ...(query.q?{classroom:{AND:[classroom,{name:search}]}}:{})} };
      if (query.childId) where.mealCountItem_countVersion_links = {some:{childId:query.childId}};
      return this.page(title,['Ngày','Lớp','Bữa ăn','Phiên bản','Suất thường','Suất riêng','Trạng thái'],query,()=>this.db.mealCountVersion.count({where}),
        (skip,take)=>this.db.mealCountVersion.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,versionNo:true,status:true,regularCount:true,specialCount:true,mealCount:{select:{serviceDate:true,mealType:true,classroom:{select:{name:true}}}}}}),
        row=>[day(row.mealCount.serviceDate),row.mealCount.classroom.name,label(row.mealCount.mealType),String(row.versionNo),String(row.regularCount),String(row.specialCount),label(row.status)],'Xem các phiên bản chốt suất đã lưu của lớp phụ trách. Chưa có thao tác chốt hoặc điều chỉnh số suất.');
    }
    if (section === 'tinh-trang-an') {
      const where: Prisma.MealConsumptionWhereInput = { ...school,child,attendance:{classroom},...(area==='phu-huynh'?{sharedWithParent:true}:{}) };
      return this.page(title,['Ngày','Trẻ','Bữa ăn','Tình trạng ăn','Đã chia sẻ với phụ huynh'],query,()=>this.db.mealConsumption.count({where}),
        (skip,take)=>this.db.mealConsumption.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,revision:true,status:true,sharedWithParent:true,child:{select:{fullName:true}},attendance:{select:{serviceDate:true,mealType:true,status:true}}}}),
        row=>[day(row.attendance.serviceDate),row.child.fullName,label(row.attendance.mealType),label(row.status),row.sharedWithParent?'Có':'Không'],area==='phu-huynh'?'Chỉ hiển thị tình trạng ăn đã được chia sẻ của trẻ có liên kết xác minh.':'Sửa mức ăn đã lưu của trẻ có mặt trong lớp phụ trách. Giữ nguyên chế độ chia sẻ với phụ huynh.',
        area==='giao-vien'?row=>({kind:'consumption',revision:row.revision,current:row.status,blocked:row.attendance.status!=='PRESENT'?'Trẻ chưa được ghi có mặt.':undefined}):undefined);
    }
    if (section === 'thong-bao') {
      const where: Prisma.NotificationRecipientWhereInput = { ...school,userId:account.id,notification:{title:search} };
      return this.page(title,['Ngày','Thông báo','Tình trạng giao','Đã đọc'],query,()=>this.db.notificationRecipient.count({where}),
        (skip,take)=>this.db.notificationRecipient.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,createdAt:true,deliveredAt:true,readAt:true,notification:{select:{title:true}}}}),
        row=>[day(row.createdAt),row.notification.title,row.deliveredAt?'Đã giao':'Chưa ghi nhận giao',row.readAt?'Đã đọc':'Chưa đọc'],'Chỉ hiển thị thông báo có người nhận đúng tài khoản. Không trả nội dung tự do hoặc liên kết thực thể có thể chứa hồ sơ riêng tư; chưa có thao tác đánh dấu đã đọc.');
    }
    throw missing();
  }

  private stock(title: string, query: BrowseQuery, account: Account) {
    const where: Prisma.StockReceiptItemWhereInput = { schoolId:account.schoolId!,receipt:{status:'CONFIRMED'},...(query.q?{OR:[{batchCode:nameSearch(query.q)},{ingredient:{name:nameSearch(query.q)}}]}:{}) };
    return this.page(title,['Nguyên liệu','Mã lô','Hạn dùng','Tồn sổ (g)','Đang giữ chỗ (g)','Khả dụng (g)'],query,()=>this.db.stockReceiptItem.count({where}),
      (skip,take)=>this.db.stockReceiptItem.findMany({where,skip,take,orderBy:[{expiresOn:'asc'},{id:'asc'}],select:{id:true,batchCode:true,quantityGrams:true,expiresOn:true,ingredient:{select:{name:true}},
        issueItems:{where:{issue:{status:'CONFIRMED'}},select:{quantityGrams:true,stockReturnItem_sourceIssueItem_links:{where:{stockReturn:{status:'CONFIRMED'}},select:{quantityGrams:true}}}},
        stockAdjustmentItem_batch_links:{where:{adjustment:{status:'CONFIRMED'},sourceIssueItemId:null},select:{quantityGrams:true,adjustment:{select:{kind:true}}}},
        inventoryReservation_batch_links:{where:{status:'ACTIVE'},select:{quantityGrams:true}},
      }}),row=>{
        let balance = new Prisma.Decimal(row.quantityGrams);
        for (const issue of row.issueItems) { balance=balance.minus(issue.quantityGrams); for(const item of issue.stockReturnItem_sourceIssueItem_links) balance=balance.plus(item.quantityGrams); }
        for(const item of row.stockAdjustmentItem_batch_links) balance=item.adjustment.kind==='CORRECTION_IN'?balance.plus(item.quantityGrams):balance.minus(item.quantityGrams);
        const reserved=row.inventoryReservation_batch_links.reduce((sum,item)=>sum.plus(item.quantityGrams),new Prisma.Decimal(0));
        const available=row.expiresOn<today()?new Prisma.Decimal(0):Prisma.Decimal.max(balance.minus(reserved),0);
        return [row.ingredient.name,row.batchCode,day(row.expiresOn),balance.toString(),reserved.toString(),available.toString()];
      },'Chỉ chứng từ đã xác nhận tham gia số dư. Lô hết hạn có khả dụng bằng 0; hao hụt đã nằm trong phiếu xuất không bị trừ lần hai. Chưa có thao tác nhập, xuất hoặc điều chỉnh.');
  }

  private async inspections(title: string, query: BrowseQuery, account: Account): Promise<TableData> {
    const schoolId=account.schoolId!; const pattern=`%${query.q}%`;
    const rows=await this.db.$queryRaw<{id:string;kind:string;code:string;at:Date;state:string;detail:string}[]>(Prisma.sql`
      SELECT * FROM (
        SELECT id::text,id::text AS ordering,'inspection' AS kind,code,COALESCE(checked_at,created_at) AS at,result::text AS state,stage::text AS detail FROM food_inspections WHERE school_id=${schoolId}::uuid AND code ILIKE ${pattern}
        UNION ALL
        SELECT id::text,id::text AS ordering,'sample' AS kind,code,stored_at AS at,status::text AS state,location AS detail FROM food_samples WHERE school_id=${schoolId}::uuid AND code ILIKE ${pattern}
      ) entries ORDER BY at DESC,ordering LIMIT 20 OFFSET ${(query.page-1)*20}`);
    const total=await this.db.foodInspection.count({where:{schoolId,code:nameSearch(query.q)}})+await this.db.foodSample.count({where:{schoolId,code:nameSearch(query.q)}});
    return {title,columns:['Sổ theo dõi','Mã','Thời điểm','Kết quả / trạng thái','Giai đoạn / nơi lưu'],rows:rows.map(row=>({id:row.id,values:[row.kind==='inspection'?'Kiểm thực':'Lưu mẫu',row.code,day(row.at),label(row.state),row.kind==='inspection'?label(row.detail):row.detail]})),total,page:query.page,pageSize:20,readOnly:true,note:'Xem hồ sơ kiểm thực và lưu mẫu đã có. Không tự hủy mẫu khi tới giờ dự kiến; chưa có thao tác ghi, xác nhận hoặc hủy mẫu.'};
  }
}
