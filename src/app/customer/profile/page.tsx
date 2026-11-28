import { CustomerProfileView } from "@/features/customer/profile/CustomerProfileView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerProfile.title,
});

export default function CustomerProfilePage() {
  return <CustomerProfileView />;
}
