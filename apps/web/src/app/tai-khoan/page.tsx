import { redirect } from 'next/navigation';
import { requireSession } from '@/chuc-nang/xac-thuc/phien-may-chu';

export default async function LegacyProfile(){await requireSession();redirect('/bang-dieu-khien/tai-khoan');}
