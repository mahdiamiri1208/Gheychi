import { BarberProfileView } from "@/features/barber/BarberProfileView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberProfile.title,
});

export default function BarberProfilePage() {
  return <BarberProfileView />;
}
