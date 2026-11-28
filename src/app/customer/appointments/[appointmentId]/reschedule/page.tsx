import { CustomerRescheduleView } from "@/features/appointments/CustomerRescheduleView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerReschedule.title,
  description: messages.routes.customerReschedule.description,
});

export default async function CustomerReschedulePage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;

  return <CustomerRescheduleView appointmentId={appointmentId} />;
}
