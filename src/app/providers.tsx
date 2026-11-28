import { StoreHydrator } from "@/hooks/useHydrated";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StoreHydrator />
      {children}
    </>
  );
}
