import { BarberCalendarView } from "@/features/barber/BarberCalendarView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberCalendar.title,
});

export default function BarberCalendarPage() {
  return <BarberCalendarView />;
}
