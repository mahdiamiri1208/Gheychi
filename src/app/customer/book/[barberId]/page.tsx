import { BookingWizard } from "@/features/booking/BookingWizard";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerBook.title,
  description: messages.routes.customerBook.description,
});

export default async function CustomerBookPage({
  params,
}: {
  params: Promise<{ barberId: string }>;
}) {
  const { barberId } = await params;
  return <BookingWizard key={barberId} barberId={barberId} />;
}
