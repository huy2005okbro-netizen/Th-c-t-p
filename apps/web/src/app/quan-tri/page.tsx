import { redirect } from 'next/navigation';
import { yeuCauVaiTro } from '@/chuc-nang/xac-thuc/phien-may-chu';

export default async function LegacyAdmin(){await yeuCauVaiTro('quan-tri');redirect('/bang-dieu-khien/quan-tri/tai-khoan');}
