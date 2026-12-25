import { layDanhMuc, LoiApi, type BoLoc } from '@/tien-ich/api';
import type { KhongGian } from '@/tien-ich/phan-quyen';

const danhMuc:string[]=["diem-danh","bao-nghi","chot-suat","tinh-trang-an"];
export function layDuLieuDiemDanh(area:KhongGian,section:string,filters:BoLoc){
  if(!danhMuc.includes(section))throw new LoiApi(404);
  return layDanhMuc(area,section,filters);
}
