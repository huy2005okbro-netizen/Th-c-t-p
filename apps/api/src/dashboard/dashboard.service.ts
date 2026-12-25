import { Injectable } from '@nestjs/common';
import type { Account } from '../auth/auth.types';
import { AuthError } from '../auth/auth.error';
import { PrismaService } from '../database/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { AREAS, type Area, type BrowseQuery, type TableData, day, label, text } from './dashboard.config';

const missing = () => new AuthError(404, 'NOT_FOUND', 'Không tìm thấy dữ liệu trong phạm vi được phép.');
const today = () => new Date(`${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })}T00:00:00.000Z`);
const nameSearch = (q: string) => q ? { contains: q, mode: 'insensitive' as const } : undefined;
const readNote = 'Đang xem dữ liệu đã lưu. Các thao tác tạo, sửa, xác nhận hoặc duyệt chưa được triển khai trên màn hình này.';

@Injectable()
export class DashboardService {
  constructor(private readonly db: PrismaService) {}

  private authorize(area: string, account: Account): Area {
    if (!Object.hasOwn(AREAS, area)) throw missing();
    const value = area as Area;
    if (!account.roles.some((role) => role.code === AREAS[value].role)) throw new AuthError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập không gian này.');
    if (value !== 'quan-tri' && !account.schoolId) throw new AuthError(403, 'SCHOOL_REQUIRED', 'Tài khoản chưa được liên kết với trường.');
    return value;
  }

  private query(raw: Record<string, unknown>, area: Area, section: string): BrowseQuery {
    if (Object.keys(raw).some((key) => !['page', 'q', 'childId', 'classroomId'].includes(key))) throw new AuthError(400, 'INVALID_FILTER', 'Bộ lọc không được hỗ trợ.');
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

  private school(account: Account) { return account.schoolId ? { schoolId: account.schoolId } : {}; }

  private classes(area: Area, account: Account): Prisma.ClassroomWhereInput {
    if (area === 'giao-vien') return { schoolId: account.schoolId!, teachers: { some: { teacherId: account.id, schoolId: account.schoolId! } } };
    if (area === 'phu-huynh') return { schoolId: account.schoolId!, enrollments: { some: { ...this.currentEnrollment(), child: this.children(area, account) } } };
    return this.school(account);
  }

  private currentEnrollment(): Prisma.EnrollmentWhereInput {
    const date = today();
    return { startsOn: { lte: date }, OR: [{ endsOn: null }, { endsOn: { gte: date } }] };
  }

  private children(area: Area, account: Account): Prisma.ChildWhereInput {
    if (area === 'giao-vien') return { schoolId: account.schoolId!, enrollments: { some: { ...this.currentEnrollment(), classroom: this.classes(area, account) } } };
    if (area === 'phu-huynh') return { schoolId: account.schoolId!, guardians: { some: { guardianId: account.id, schoolId: account.schoolId!, verifiedAt: { not: null }, guardian: { isActive: true, verifiedAt: { not: null } } } } };
    return this.school(account);
  }

  private async validateScope(area: Area, account: Account, query: BrowseQuery) {
    if (query.childId && !await this.db.child.findFirst({ where: { AND: [this.children(area, account), { id: query.childId }] }, select: { id: true } })) throw missing();
    if (query.classroomId && !await this.db.classroom.findFirst({ where: { AND: [this.classes(area, account), { id: query.classroomId }] }, select: { id: true } })) throw missing();
  }

  private async page<T extends { id: string }>(title: string, columns: string[], query: BrowseQuery, count: () => Promise<number>, find: (skip: number, take: number) => Promise<T[]>, values: (row: T) => string[], note = readNote): Promise<TableData> {
    const pageSize = 20;
    const [total, rows] = await Promise.all([count(), find((query.page - 1) * pageSize, pageSize)]);
    return { title, columns, rows: rows.map((row) => ({ id: row.id, values: values(row) })), total, page: query.page, pageSize, readOnly: true, note };
  }

  async overview(requested: string, account: Account) {
    const area = this.authorize(requested, account);
    const school = this.school(account);
    const config = AREAS[area];
    let metrics: { label: string; value: number }[];
    if (area === 'quan-tri') metrics = await Promise.all([
      this.db.user.count({ where: school }).then(value => ({ label: 'Tài khoản', value })), this.db.classroom.count({ where: school }).then(value => ({ label: 'Lớp học', value })), this.db.child.count({ where: school }).then(value => ({ label: 'Hồ sơ trẻ', value })),
    ]);
    else if (area === 'giao-vien') metrics = await Promise.all([
      this.db.classroom.count({ where: this.classes(area, account) }).then(value => ({ label: 'Lớp được phân công', value })), this.db.child.count({ where: this.children(area, account) }).then(value => ({ label: 'Trẻ thuộc lớp phụ trách', value })),
      this.db.mealAttendance.count({ where: { ...school, classroom: this.classes(area, account) } }).then(value => ({ label: 'Lượt điểm danh đã lưu', value })),
    ]);
    else if (area === 'phu-huynh') metrics = await Promise.all([
      this.db.child.count({ where: this.children(area, account) }).then(value => ({ label: 'Trẻ đã liên kết và xác minh', value })), this.db.absenceRequest.count({ where: { ...school, guardianId: account.id, guardianChild: { child: this.children(area, account) } } }).then(value => ({ label: 'Yêu cầu nghỉ đã gửi', value })),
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
    return { title: config.name, metrics, modules: Object.entries(config.sections).map(([slug, title]) => ({ slug, title })), readOnly: true, updatedAt: new Date().toISOString() };
  }

  async browse(requested: string, section: string, raw: Record<string, unknown>, account: Account): Promise<TableData> {
    const area = this.authorize(requested, account);
    const sections: Record<string, string> = AREAS[area].sections;
    if (!Object.hasOwn(sections, section)) throw missing();
    const query = this.query(raw, area, section);
    await this.validateScope(area, account, query);
    const title = sections[section];
    const school = this.school(account);
    const search = nameSearch(query.q);
    const child: Prisma.ChildWhereInput = { AND: [this.children(area, account), { id: query.childId, fullName: search }, ...(query.classroomId ? [{ enrollments: { some: { ...this.currentEnrollment(), classroomId: query.classroomId } } }] : [])] };
    const classroom: Prisma.ClassroomWhereInput = { AND: [this.classes(area, account), { id: query.classroomId }] };

    if (section === 'tai-khoan') {
      const where: Prisma.UserWhereInput = { ...school, ...(query.q ? { OR: [{ fullName: search }, { email: search }, { username: search }] } : {}) };
      return this.page(title, ['Họ và tên','Email','Tên đăng nhập','Vai trò','Trạng thái'], query, () => this.db.user.count({ where }),
        (skip,take) => this.db.user.findMany({ where, skip,take, orderBy: { email: 'asc' }, select: { id:true,fullName:true,email:true,username:true,isActive:true,deactivatedAt:true,roles:{select:{role:{select:{name:true}}}} } }),
        row => [row.fullName,row.email,text(row.username),row.roles.map(item=>item.role.name).join(', '),row.isActive&&!row.deactivatedAt?'Hoạt động':'Đã khóa']);
    }
    if (section === 'lop-hoc' || section === 'lop-cua-toi') {
      const where: Prisma.ClassroomWhereInput = { AND: [classroom, { name: search }] };
      return this.page(title,['Mã lớp','Tên lớp','Nhóm tuổi','Sức chứa','Trạng thái'],query,()=>this.db.classroom.count({where}),
        (skip,take)=>this.db.classroom.findMany({where,skip,take,orderBy:{name:'asc'},select:{id:true,code:true,name:true,ageGroup:true,capacity:true,isActive:true}}),
        row=>[row.code,row.name,label(row.ageGroup),String(row.capacity),row.isActive?'Hoạt động':'Ngừng hoạt động'], area==='giao-vien'?'Chỉ hiển thị lớp đã được phân công cho tài khoản giáo viên. Chưa có thao tác sửa lớp.':readNote);
    }
    if (section === 'tre-em' || section === 'con-cua-toi') {
      return this.page(title,['Mã trẻ','Họ và tên','Ngày sinh','Giới tính','Lớp đang học'],query,()=>this.db.child.count({where:child}),
        (skip,take)=>this.db.child.findMany({where:child,skip,take,orderBy:{fullName:'asc'},select:{id:true,code:true,fullName:true,dateOfBirth:true,gender:true,enrollments:{where:this.currentEnrollment(),select:{classroom:{select:{name:true}}}}}}),
        row=>[row.code,row.fullName,day(row.dateOfBirth),label(row.gender),row.enrollments.map(item=>item.classroom.name).join(', ')||'Chưa có lớp hiện tại'],area==='phu-huynh'?'Chỉ hiển thị trẻ có liên kết người giám hộ đã xác minh. Không trả ghi chú y tế hoặc hồ sơ của trẻ khác.':readNote);
    }
    if (section === 'nhat-ky') {
      const where: Prisma.AuditLogWhereInput = { ...school, ...(query.q?{actor:{fullName:search}}:{}) };
      return this.page(title,['Thời điểm','Người thao tác','Thao tác','Đối tượng'],query,()=>this.db.auditLog.count({where}),
        (skip,take)=>this.db.auditLog.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,createdAt:true,action:true,entityType:true,actor:{select:{fullName:true}}}}),
        row=>[day(row.createdAt),row.actor?.fullName??'Hệ thống',label(row.action),label(row.entityType)],'Chỉ xem nhật ký đã có. Nội dung chi tiết có thể chứa thông tin riêng tư không được trả về màn hình này.');
    }
    if (section === 'nguyen-lieu') {
      const where: Prisma.IngredientWhereInput = { name: search };
      return this.page(title,['Mã','Nguyên liệu','Năng lượng / 100 g','Đạm / 100 g','Béo / 100 g','Bột đường / 100 g'],query,()=>this.db.ingredient.count({where}),
        (skip,take)=>this.db.ingredient.findMany({where,skip,take,orderBy:{name:'asc'},select:{id:true,code:true,name:true,energyKcal:true,proteinGrams:true,fatGrams:true,carbGrams:true}}),
        row=>[row.code,row.name,text(row.energyKcal),text(row.proteinGrams),text(row.fatGrams),text(row.carbGrams)],'Danh mục hiện có; dưỡng chất tính trên 100 g phần ăn được. Thiếu dữ liệu không được thay bằng 0. Chưa có thao tác thêm hoặc sửa.');
    }
    if (section === 'mon-an') {
      const where: Prisma.DishVersionWhereInput = { ...school, name: search };
      return this.page(title,['Món ăn','Phiên bản','Khối lượng thành phẩm (g)','Trạng thái'],query,()=>this.db.dishVersion.count({where}),
        (skip,take)=>this.db.dishVersion.findMany({where,skip,take,orderBy:[{name:'asc'},{versionNo:'desc'}],select:{id:true,name:true,versionNo:true,yieldGrams:true,status:true}}),
        row=>[row.name,String(row.versionNo),text(row.yieldGrams),label(row.status)]);
    }
    if (section === 'thuc-don' || section === 'duyet-thuc-don' || section === 'canh-bao') {
      const where: Prisma.MenuVersionWhereInput = { ...school, ...(section==='duyet-thuc-don'?{status:'PENDING_APPROVAL' as const}:{}), ...(section==='canh-bao'?{OR:[{needsReview:true},{status:'NEEDS_CHANGES' as const}]}:{}),
        menu: { ...(query.q?{notes:search}:{}), ...(area==='phu-huynh'?{classrooms:{some:{classroom:this.classes(area,account)}}}:{}) },
        ...(area==='phu-huynh'?{status:'PUBLISHED' as const,publishedAt:{not:null},needsReview:false}:{}) };
      return this.page(title,['Ngày phục vụ','Nhóm tuổi','Phiên bản','Trạng thái','Cần rà soát'],query,()=>this.db.menuVersion.count({where}),
        (skip,take)=>this.db.menuVersion.findMany({where,skip,take,orderBy:[{menu:{serviceDate:'desc'}},{versionNo:'desc'},{id:'asc'}],select:{id:true,versionNo:true,status:true,needsReview:true,menu:{select:{serviceDate:true,ageGroup:true}}}}),
        row=>[day(row.menu.serviceDate),label(row.menu.ageGroup),String(row.versionNo),label(row.status),row.needsReview?'Có':'Không'],
        area==='phu-huynh'?'Chỉ hiển thị phiên bản đã công bố, không cần rà soát và gắn với lớp của trẻ đã liên kết. Chưa có dữ liệu được công bố thì danh sách để trống.':section==='duyet-thuc-don'?'Danh sách phiên bản chờ duyệt. Thao tác duyệt hoặc trả lại chưa được triển khai.':section==='canh-bao'?'Các phiên bản cần rà soát hoặc chỉnh sửa; đây không phải kết luận an toàn dinh dưỡng.':readNote);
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
        (skip,take)=>this.db.mealAttendance.findMany({where,skip,take,orderBy:[{serviceDate:'desc'},{id:'asc'}],select:{id:true,serviceDate:true,mealType:true,status:true,child:{select:{fullName:true}},classroom:{select:{name:true}}}}),
        row=>[day(row.serviceDate),row.child.fullName,row.classroom.name,label(row.mealType),label(row.status)],'Chỉ xem điểm danh theo từng bữa thuộc lớp được phân công. Chưa có thao tác ghi hoặc sửa điểm danh.');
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
        (skip,take)=>this.db.mealConsumption.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,status:true,sharedWithParent:true,child:{select:{fullName:true}},attendance:{select:{serviceDate:true,mealType:true}}}}),
        row=>[day(row.attendance.serviceDate),row.child.fullName,label(row.attendance.mealType),label(row.status),row.sharedWithParent?'Có':'Không'],area==='phu-huynh'?'Chỉ hiển thị tình trạng ăn đã được chia sẻ của trẻ có liên kết xác minh.':'Chỉ xem dữ liệu trong lớp được phân công. Chưa có thao tác ghi tình trạng ăn.');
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
