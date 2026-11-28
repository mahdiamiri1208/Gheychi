import { CustomerDashboard } from "@/features/customer/dashboard/CustomerDashboard";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerDashboard.title,
  description: messages.routes.customerDashboard.description,
});

export default function CustomerDashboardPage() {
  return <CustomerDashboard />;
}
