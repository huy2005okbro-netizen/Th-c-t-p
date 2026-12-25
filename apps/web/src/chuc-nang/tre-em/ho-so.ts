export const danhMuc = {
  'lop-hoc': ['Lớp học','lớp học','Phân công giáo viên và kiểm tra sĩ số trước khi nhận trẻ.'],
  'tre-em': ['Hồ sơ trẻ','trẻ','Mở chi tiết để xem người giám hộ, chế độ ăn, dị ứng và lịch sử chuyển lớp.'],
  'phu-huynh': ['Phụ huynh','phụ huynh','Xác minh danh tính trước khi liên kết. Đổi email hoặc ngừng tài khoản sẽ thu hồi các liên kết.'],
  'lien-ket': ['Liên kết phụ huynh–trẻ','liên kết','Chỉ liên kết đã xác minh mới cấp quyền xem trẻ. Có thể thu hồi và xác minh lại.'],
  'di-ung': ['Dị ứng','dị ứng','Ghi theo nguồn đã được xác nhận. Khi chưa có bản ghi, tình trạng dị ứng của trẻ vẫn chưa xác định.'],
} as const;
export type Loai = keyof typeof danhMuc;
export type Lenh = 'them' | 'sua' | 'ngung' | 'khoi-phuc';
export type TuyChon = {id:string;name:string};
export type HoSo = {
  fields: Record<string,string>; values:string[]; active:boolean; locked?:boolean;
  details?:Record<string,string[]>;
};
export type DanhSach = {
  rows:HoSo[]; columns:string[]; total:number; page:number; pageSize:number; today:string;
  schoolId:string; schools:TuyChon[]; options:Record<string,TuyChon[]>;
};
export const cap = (kind:Loai) => kind==='lien-ket'||kind==='di-ung';
export const tieuDe = (kind:Loai, op:Lenh) => {
  if (op==='ngung' && kind==='di-ung') return 'Gỡ dị ứng';
  if (op==='ngung' && kind==='lien-ket') return 'Thu hồi liên kết';
  return ({them:'Thêm',sua:'Chỉnh sửa',ngung:'Ngừng', 'khoi-phuc':'Khôi phục'})[op]+' '+danhMuc[kind][1];
};
