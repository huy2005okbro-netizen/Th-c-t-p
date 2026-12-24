import { requireSession } from '@/lib/auth-server';
import { SessionPanel } from '@/components/session-panel';
import { HealthDashboard } from '@/components/health-dashboard';

export const metadata = { title: 'Tổng quan | NutriNest' };
export default async function DashboardPage() {
  const session = await requireSession();
  return <><div className="protected-heading"><SessionPanel session={session} /></div><HealthDashboard authenticated /></>;
}
