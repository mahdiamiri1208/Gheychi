import { BarberDashboardView } from "@/features/barber/BarberDashboardView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberDashboard.title,
});

export default function BarberDashboardPage() {
  return <BarberDashboardView />;
}
