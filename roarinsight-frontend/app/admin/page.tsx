import type { Metadata } from "next";
import { AdminPortal } from "@/components/admin-portal";

export const metadata: Metadata = {
  title: "Owner Desk | RoarInsightCorp",
};

export default function AdminPage() {
  return <AdminPortal />;
}
