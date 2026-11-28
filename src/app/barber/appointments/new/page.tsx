import { BarberManualBookingView } from "@/features/barber/BarberManualBookingView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberNewAppointment.title,
});

export default async function BarberNewAppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; time?: string }>;
}) {
  const { date, time } = await searchParams;
  return <BarberManualBookingView initialDate={date} initialTime={time} />;
}
