import type { Metadata } from "next";
import { HistoricalConfirmationView } from "@/features/appointments/HistoricalConfirmationView";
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
    title: messages.historicalConfirmation.title,
    description: messages.historicalConfirmation.description,
    path: routes.historicalConfirmation(appointmentId),
  });
}

export default async function HistoricalConfirmationPage({
  params,
}: ConfirmationPageProps) {
  const { appointmentId } = await params;

  return (
    <div className="container-page py-10 sm:py-14">
      <HistoricalConfirmationView appointmentId={appointmentId} />
    </div>
  );
}
