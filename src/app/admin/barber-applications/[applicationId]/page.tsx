import { AdminApplicationDetailView } from "@/features/admin/AdminApplicationDetailView";
import { messages } from "@/messages/fa";
import { createNoindexMetadata } from "../../../seo";

export const metadata = createNoindexMetadata({
  title: messages.routes.adminApplication.title,
});

export default async function AdminApplicationPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { applicationId } = await params;
  return <AdminApplicationDetailView applicationId={applicationId} />;
}
