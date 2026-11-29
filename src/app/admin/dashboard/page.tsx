import { AdminDashboardView } from "@/features/admin/AdminDashboardView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.adminDashboard.title,
});

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}
