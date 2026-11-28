import { BarberBlockedTimesView } from "@/features/barber/BarberBlockedTimesView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.barberBlockedTimes.title,
});

export default async function BarberBlockedTimesPage({
  searchParams,
}: {
  searchParams: Promise<{
    create?: string;
    date?: string;
    time?: string;
    edit?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <BarberBlockedTimesView
      initialCreate={params.create === "1"}
      initialDate={params.date}
      initialTime={params.time}
      editId={params.edit}
    />
  );
}
