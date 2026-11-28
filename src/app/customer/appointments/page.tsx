import { CustomerAppointmentsView } from "@/features/appointments/CustomerAppointmentsView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.customerAppointments.title,
  description: messages.routes.customerAppointments.description,
});

export default async function CustomerAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const initialTab = Array.isArray(resolvedSearchParams.tab)
    ? resolvedSearchParams.tab[0]
    : resolvedSearchParams.tab;

  return (
    <CustomerAppointmentsView
      key={initialTab ?? "all"}
      initialTab={initialTab}
    />
  );
}
