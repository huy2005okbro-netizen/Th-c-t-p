import { layDanhMuc, LoiApi, type BoLoc } from '@/tien-ich/api';
import type { KhongGian } from '@/tien-ich/phan-quyen';

const danhMuc:string[]=["thuc-don","thuc-don-da-duyet","duyet-thuc-don","canh-bao","nguyen-lieu","mon-an","khau-phan","du-tru","chi-phi"];
export function layDuLieuThucDon(area:KhongGian,section:string,filters:BoLoc){
  if(!danhMuc.includes(section))throw new LoiApi(404);
  return layDanhMuc(area,section,filters);
}
