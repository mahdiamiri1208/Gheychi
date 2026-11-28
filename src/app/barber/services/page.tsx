import { BarberServicesView } from "@/features/barber/BarberServicesView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberServices.title,
});

export default function BarberServicesPage() {
  return <BarberServicesView />;
}
