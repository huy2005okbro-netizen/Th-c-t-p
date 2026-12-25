import { redirect } from 'next/navigation';
import { requireSession } from '@/chuc-nang/xac-thuc/phien-may-chu';
import { trangMacDinh } from '@/tien-ich/phan-quyen';

export default async function LegacyOverview(){const session=await requireSession();redirect(trangMacDinh(session.account));}
