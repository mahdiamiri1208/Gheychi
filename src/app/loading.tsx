import { LoadingSkeleton } from "@/components/shared";

export default function Loading() {
  return (
    <main className="container-page py-10" aria-busy="true">
      <LoadingSkeleton />
    </main>
  );
}
