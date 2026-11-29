import { CustomerApplicationsView } from "@/features/applications/CustomerApplicationsView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerApplications.title,
});

export default function CustomerApplicationsPage() {
  return <CustomerApplicationsView />;
}
