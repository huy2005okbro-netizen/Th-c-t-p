import type { AppRole } from '../auth/auth.types';

export const AREAS = {
  'quan-tri': { role: 'ADMIN', name: 'Quản trị viên', sections: { 'tai-khoan': 'Tài khoản và vai trò', 'lop-hoc': 'Lớp học', 'tre-em': 'Hồ sơ trẻ', 'lien-ket-phu-huynh-tre': 'Liên kết phụ huynh–trẻ', 'nhat-ky': 'Nhật ký thao tác' } },
  'ban-giam-hieu': { role: 'PRINCIPAL', name: 'Ban giám hiệu', sections: { 'duyet-thuc-don': 'Duyệt thực đơn', 'canh-bao': 'Cảnh báo', 'bao-cao': 'Báo cáo' } },
  'dinh-duong': { role: 'NUTRITIONIST', name: 'Nhân viên dinh dưỡng', sections: { 'nguyen-lieu': 'Nguyên liệu', 'mon-an': 'Món ăn và công thức', 'thuc-don': 'Thực đơn', 'khau-phan': 'Tính khẩu phần', 'du-tru': 'Dự trù', 'chi-phi': 'Chi phí' } },
  'nha-bep': { role: 'KITCHEN', name: 'Nhân viên nhà bếp', sections: { 'thuc-don-da-duyet': 'Thực đơn đã duyệt', 'chuan-bi-bua-an': 'Chuẩn bị bữa ăn', 'nguyen-lieu': 'Nguyên liệu', 'kho': 'Kho', 'nha-cung-cap': 'Nhà cung cấp', 'kiem-thuc-luu-mau': 'Kiểm thực và lưu mẫu' } },
  'giao-vien': { role: 'TEACHER', name: 'Giáo viên', sections: { 'lop-cua-toi': 'Lớp được phân công', 'diem-danh': 'Điểm danh', 'bao-nghi': 'Báo nghỉ', 'chot-suat': 'Chốt suất', 'tinh-trang-an': 'Tình trạng ăn' } },
  'phu-huynh': { role: 'PARENT', name: 'Phụ huynh', sections: { 'con-cua-toi': 'Trẻ đã liên kết', 'thuc-don': 'Thực đơn', 'bao-nghi': 'Báo nghỉ', 'tinh-trang-an': 'Tình trạng ăn', 'thong-bao': 'Thông báo' } },
} as const satisfies Record<string, { role: AppRole; name: string; sections: Record<string, string> }>;
export type Area = keyof typeof AREAS;
export type BrowseQuery = { page: number; q: string; childId?: string; classroomId?: string };
export type RowAction = { kind: 'ingredient' | 'review' | 'attendance' | 'consumption'; revision: number; current?: string; blocked?: string };
export type TableData = { title: string; columns: string[]; rows: { id: string; values: string[]; action?: RowAction }[]; total: number; page: number; pageSize: number; readOnly: boolean; note: string };

const labels: Record<string, string> = {
  'nguyen-lieu':'Nguyên liệu','lop-hoc':'Lớp học','tre-em':'Hồ sơ trẻ','phu-huynh':'Phụ huynh','lien-ket':'Liên kết phụ huynh–trẻ','di-ung':'Dị ứng',
  DEACTIVATE:'Ngừng hoạt động', RESTORE:'Khôi phục', INACTIVE:'Ngừng áp dụng',
  NURSERY: 'Nhà trẻ', KINDERGARTEN_3_4: 'Mẫu giáo 3–4 tuổi', KINDERGARTEN_4_5: 'Mẫu giáo 4–5 tuổi', KINDERGARTEN_5_6: 'Mẫu giáo 5–6 tuổi',
  MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác', DRAFT: 'Bản nháp', PENDING_APPROVAL: 'Chờ duyệt', APPROVED: 'Đã duyệt', PUBLISHED: 'Đã công bố', ARCHIVED: 'Đã lưu trữ', NEEDS_CHANGES: 'Cần chỉnh sửa',
  BREAKFAST: 'Bữa sáng', LUNCH: 'Bữa trưa', AFTERNOON_SNACK: 'Bữa phụ chiều', DINNER: 'Bữa tối', PRESENT: 'Có mặt', ABSENT: 'Vắng', EXCUSED: 'Nghỉ có phép', NOT_MARKED: 'Chưa điểm danh',
  PENDING: 'Chờ xử lý', REJECTED: 'Từ chối', CANCELLED: 'Đã hủy', CONFIRMED: 'Đã xác nhận', FINISHED: 'Ăn hết', PARTIAL: 'Ăn một phần', SKIPPED: 'Không ăn', UNKNOWN: 'Chưa có thông tin',
  PLANNED: 'Đã lên kế hoạch', PREPARING: 'Đang chuẩn bị', COMPLETED: 'Đã hoàn thành', PASS: 'Đạt', FAIL: 'Không đạt', STORED: 'Đang lưu', DISPOSED: 'Đã hủy mẫu',
  RECEIVING: 'Khi tiếp nhận', BEFORE_PREPARATION: 'Trước chế biến', BEFORE_SERVING: 'Trước phục vụ', RELEASED: 'Đã phát hành', DECLARED: 'Đã khai báo', VERIFIED: 'Đã xác minh',
  SEED: 'Khởi tạo dữ liệu mẫu', SEED_DEMO: 'Khởi tạo dữ liệu mẫu', CREATE: 'Tạo mới', UPDATE: 'Cập nhật', DELETE: 'Xóa', LOGIN: 'Đăng nhập', LOGOUT: 'Đăng xuất',
  APPROVE: 'Duyệt', RETURN: 'Trả lại', MenuVersion: 'Phiên bản thực đơn', MealAttendance: 'Điểm danh theo bữa', MealConsumption: 'Tình trạng ăn',
  SYSTEM: 'Hệ thống', users: 'Tài khoản', User: 'Tài khoản', children: 'Hồ sơ trẻ', Child: 'Hồ sơ trẻ', menus: 'Thực đơn', Menu: 'Thực đơn', School: 'Trường học',
};
export const label = (value: string | null | undefined) => value ? labels[value] ?? 'Chưa phân loại' : 'Chưa có dữ liệu';
export const day = (value: Date | null | undefined) => value ? value.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Chưa có dữ liệu';
export const text = (value: unknown) => value === null || value === undefined ? 'Chưa có dữ liệu' : String(value);
