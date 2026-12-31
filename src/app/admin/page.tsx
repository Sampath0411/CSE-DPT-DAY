import type { Metadata } from "next";
import StaffDashboard from "@/components/staff/StaffDashboard";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <StaffDashboard portal="admin" />;
}
