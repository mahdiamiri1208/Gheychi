import { BecomeABarberView } from "@/features/applications/BecomeABarberView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerBecomeABarber.title,
});

export default function BecomeABarberPage() {
  return <BecomeABarberView />;
}
