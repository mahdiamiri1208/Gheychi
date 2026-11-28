import { BarberAppointmentDetailsView } from "@/features/barber/BarberAppointmentDetailsView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberAppointment.title,
  description: messages.routes.customerAppointment.description,
});

export default async function BarberAppointmentPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;
  return <BarberAppointmentDetailsView appointmentId={appointmentId} />;
}
