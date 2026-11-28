import { CustomerNoShowResponseView } from "@/features/no-show/CustomerNoShowResponseView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerNoShowResponse.title,
  description: messages.noShowResponse.description,
});

export default async function CustomerNoShowResponsePage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;

  return <CustomerNoShowResponseView appointmentId={appointmentId} />;
}
