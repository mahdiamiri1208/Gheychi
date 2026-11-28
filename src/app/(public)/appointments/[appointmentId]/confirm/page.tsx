import type { Metadata } from "next";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../../seo";

interface ConfirmationPageProps {
  params: Promise<{ appointmentId: string }>;
}

export async function generateMetadata({
  params,
}: ConfirmationPageProps): Promise<Metadata> {
  const { appointmentId } = await params;

  return createNoindexMetadata({
    title: messages.components.appointment.confirmation,
    description: messages.foundation.phasePlaceholderDescription,
    path: routes.historicalConfirmation(appointmentId),
  });
}

export default function HistoricalConfirmationPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <RoutePlaceholder
        title={messages.components.appointment.confirmation}
        description={messages.foundation.phasePlaceholderDescription}
      />
    </div>
  );
}
