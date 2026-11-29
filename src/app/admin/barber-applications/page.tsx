import { AdminApplicationsView } from "@/features/admin/AdminApplicationsView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.adminApplications.title,
});

export default function AdminApplicationsPage() {
  return <AdminApplicationsView />;
}
