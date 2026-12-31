import type { Metadata } from "next";
import StaffDashboard from "@/components/staff/StaffDashboard";

export const metadata: Metadata = {
  title: "Organizers",
  robots: { index: false, follow: false },
};

export default function OrganizerPage() {
  return <StaffDashboard portal="organizer" />;
}
