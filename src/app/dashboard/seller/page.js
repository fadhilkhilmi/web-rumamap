import DashboardPage from "../../../components/dashboard/dashboard-page";
import { requireDashboardRole } from "../../../lib/auth/server";

export default async function SellerPage() {
  await requireDashboardRole("SELLER");
  return <DashboardPage role="seller" />;
}
