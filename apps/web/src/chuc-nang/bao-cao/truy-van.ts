import { layDanhMuc, LoiApi, type BoLoc } from '@/tien-ich/api';
import type { KhongGian } from '@/tien-ich/phan-quyen';

const danhMuc:string[]=["bao-cao","nhat-ky"];
export function layDuLieuBaoCao(area:KhongGian,section:string,filters:BoLoc){
  if(!danhMuc.includes(section))throw new LoiApi(404);
  return layDanhMuc(area,section,filters);
}
