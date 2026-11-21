import DashboardPage from "../../../components/dashboard/dashboard-page";
import { requireDashboardRole } from "../../../lib/auth/server";

export default async function AdminPage() {
  await requireDashboardRole("ADMIN");
  return <DashboardPage role="admin" />;
}
