import { cookies } from 'next/headers';

export const SESSION_COOKIE='nutrinest_session';
export type BoLoc={page?:string;q?:string;childId?:string;classroomId?:string};
export type ThaoTac={kind:'review'|'attendance'|'consumption';revision:number;current?:string;blocked?:string};
export type BangDuLieu={title:string;columns:string[];rows:{id:string;values:string[];action?:ThaoTac}[];total:number;page:number;pageSize:number;readOnly:boolean;note:string};
export type TongQuan={title:string;metrics:{label:string;value:number}[];modules:{slug:string;title:string}[];updatedAt:string};
export class LoiApi extends Error {constructor(public readonly status:number){super('Chưa tải được dữ liệu. Vui lòng thử lại.');}}

export function backendUrl(path:string){
  const origin=process.env.API_INTERNAL_URL??process.env.NEXT_PUBLIC_API_URL??'http://localhost:3001';
  const url=new URL(origin);
  if(!['http:','https:'].includes(url.protocol)||url.origin!==origin||url.username||url.password)throw new Error('Cấu hình địa chỉ dịch vụ chưa hợp lệ.');
  if(!path.startsWith('/')||path.startsWith('//'))throw new Error('Đường dẫn dịch vụ không hợp lệ.');
  return `${origin}/api${path}`;
}
export async function backendGet(path:string){
  const token=(await cookies()).get(SESSION_COOKIE)?.value;
  return fetch(backendUrl(path),{headers:token&&/^[A-Za-z0-9_-]{43}$/.test(token)?{cookie:`${SESSION_COOKIE}=${token}`}:{},cache:'no-store',signal:AbortSignal.timeout(8000)});
}
export async function docDuLieu<T>(path:string):Promise<T>{
  let response:Response;
  try{response=await backendGet(path);}catch{throw new LoiApi(503);}
  if(!response.ok)throw new LoiApi(response.status);
  try{return await response.json() as T;}catch{throw new LoiApi(503);}
}
export function layDanhMuc(area:string,section:string,filters:BoLoc){
  const query=new URLSearchParams();
  for(const [key,value]of Object.entries(filters))if(value)query.set(key,value);
  return docDuLieu<BangDuLieu>(`/bang-dieu-khien/${encodeURIComponent(area)}/${encodeURIComponent(section)}?${query}`);
}
