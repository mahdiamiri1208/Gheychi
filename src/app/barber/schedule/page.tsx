import { BarberScheduleView } from "@/features/barber/BarberScheduleView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberSchedule.title,
});

export default function BarberSchedulePage() {
  return <BarberScheduleView />;
}
