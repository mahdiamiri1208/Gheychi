import { BarberAppointmentsView } from "@/features/barber/BarberAppointmentsView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberAppointments.title,
});

export default function BarberAppointmentsPage() {
  return <BarberAppointmentsView />;
}
