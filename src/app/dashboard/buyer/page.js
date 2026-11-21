import DashboardPage from "../../../components/dashboard/dashboard-page";
import { requireDashboardRole } from "../../../lib/auth/server";

export default async function BuyerPage() {
  await requireDashboardRole("BUYER");
  return <DashboardPage role="buyer" />;
}
