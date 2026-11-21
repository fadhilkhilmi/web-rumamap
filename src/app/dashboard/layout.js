import DashboardLayout from "../../components/dashboard/dashboard-layout";
import { requireDashboardSession } from "../../lib/auth/server";
import "./dashboard.css";

export const metadata = {
  title: "Dashboard RumaMap",
  description:
    "Dashboard RumaMap untuk pembeli, penjual, agen, dan administrator — mode demonstrasi.",
};

export default async function Layout({ children }) {
  await requireDashboardSession();
  return <DashboardLayout>{children}</DashboardLayout>;
}
