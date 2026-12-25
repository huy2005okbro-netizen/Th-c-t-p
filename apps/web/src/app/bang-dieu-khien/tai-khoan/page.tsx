import { requireSession } from '@/chuc-nang/xac-thuc/phien-may-chu';

export const metadata={title:'Hồ sơ cá nhân | NutriNest'};
export default async function Profile(){
  const session=await requireSession();
  return <><div className="bang-tieu-de"><p>TÀI KHOẢN CỦA BẠN</p><h1>Hồ sơ cá nhân</h1><span>Thông tin tài khoản và vai trò đang được cấp.</span></div><section className="bang-ho-so"><dl>{[
    ['Họ và tên',session.account.fullName],['Email',session.account.email],['Tên đăng nhập',session.account.username??'Chưa được cấp — hãy dùng email'],['Vai trò',session.account.roles.map(role=>role.name).join(', ')],['Phiên hết hạn',new Date(session.expiresAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+' (giờ Việt Nam)'],
  ].map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></section></>;
}
