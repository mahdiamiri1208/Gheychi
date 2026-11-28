import { CustomerAppointmentDetailsView } from "@/features/appointments/CustomerAppointmentDetailsView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerAppointment.title,
  description: messages.routes.customerAppointment.description,
});

export default async function CustomerAppointmentPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;

  return <CustomerAppointmentDetailsView appointmentId={appointmentId} />;
}
