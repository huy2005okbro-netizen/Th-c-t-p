export type AppRole = 'ADMIN' | 'PRINCIPAL' | 'NUTRITIONIST' | 'KITCHEN' | 'TEACHER' | 'PARENT';
export type Account = {
  id: string; email: string; username: string | null; fullName: string; schoolId: string | null;
  roles: { code: AppRole; name: string }[];
};
export type Session = { account: Account; expiresAt: string };
export const roleDescriptions: Record<AppRole, string> = {
  ADMIN: 'Quản lý tài khoản và quyền truy cập hệ thống.',
  PRINCIPAL: 'Theo dõi kế hoạch, phê duyệt thực đơn và báo cáo của trường.',
  NUTRITIONIST: 'Chuẩn bị dữ liệu dinh dưỡng, công thức và kế hoạch thực đơn.',
  KITCHEN: 'Theo dõi định lượng, kho, chế biến và lưu mẫu.',
  TEACHER: 'Theo dõi lớp phụ trách, điểm danh và tình trạng ăn của trẻ.',
  PARENT: 'Theo dõi thực đơn và thông tin của trẻ được liên kết.',
};
