import type { Account, AppRole } from '@/chuc-nang/xac-thuc/kieu';

export const KHONG_GIAN = {
  'quan-tri': { role:'ADMIN', name:'Quản trị viên', description:'Quản lý tài khoản, vai trò, lớp học và hồ sơ trẻ.', sections:{'tai-khoan':'Tài khoản và vai trò','lop-hoc':'Lớp học','tre-em':'Hồ sơ trẻ','lien-ket-phu-huynh-tre':'Liên kết phụ huynh–trẻ','nhat-ky':'Nhật ký thao tác'} },
  'ban-giam-hieu': {role:'PRINCIPAL',name:'Ban giám hiệu',description:'Duyệt hoặc trả lại thực đơn, theo dõi cảnh báo và báo cáo của trường.',sections:{'duyet-thuc-don':'Duyệt thực đơn','canh-bao':'Cảnh báo','bao-cao':'Báo cáo'}},
  'dinh-duong': {role:'NUTRITIONIST',name:'Nhân viên dinh dưỡng',description:'Nguyên liệu, công thức và kế hoạch dinh dưỡng trong cùng một không gian.',sections:{'nguyen-lieu':'Nguyên liệu','mon-an':'Món ăn và công thức','thuc-don':'Thực đơn','khau-phan':'Tính khẩu phần','du-tru':'Dự trù','chi-phi':'Chi phí'}},
  'nha-bep': {role:'KITCHEN',name:'Nhân viên nhà bếp',description:'Theo dõi bữa ăn, nguyên liệu trong kho và các sổ kiểm thực.',sections:{'thuc-don-da-duyet':'Thực đơn đã duyệt','chuan-bi-bua-an':'Chuẩn bị bữa ăn','nguyen-lieu':'Nguyên liệu','kho':'Kho','nha-cung-cap':'Nhà cung cấp','kiem-thuc-luu-mau':'Kiểm thực và lưu mẫu'}},
  'giao-vien': {role:'TEACHER',name:'Giáo viên',description:'Theo dõi lớp được phân công và hành trình bữa ăn của trẻ.',sections:{'lop-cua-toi':'Lớp được phân công','diem-danh':'Điểm danh','bao-nghi':'Báo nghỉ','chot-suat':'Chốt suất','tinh-trang-an':'Tình trạng ăn'}},
  'phu-huynh': {role:'PARENT',name:'Phụ huynh',description:'Theo dõi thông tin được chia sẻ của trẻ đã liên kết và xác minh.',sections:{'con-cua-toi':'Trẻ đã liên kết','thuc-don':'Thực đơn','bao-nghi':'Báo nghỉ','tinh-trang-an':'Tình trạng ăn','thong-bao':'Thông báo'}},
} as const satisfies Record<string,{role:AppRole;name:string;description:string;sections:Record<string,string>}>;
export type KhongGian = keyof typeof KHONG_GIAN;
export const duongDanKhongGian=(area:KhongGian)=>`/bang-dieu-khien/${area}`;
export const laKhongGian=(value:string):value is KhongGian=>Object.hasOwn(KHONG_GIAN,value);
export const coQuyen=(account:Account,area:KhongGian)=>account.roles.some(role=>role.code===KHONG_GIAN[area].role);
export const cacKhongGian=(account:Account)=>(Object.keys(KHONG_GIAN) as KhongGian[]).filter(area=>coQuyen(account,area));
export const trangMacDinh=(account:Account)=>{const area=cacKhongGian(account)[0];return area?duongDanKhongGian(area):'/khong-co-quyen';};
