"use client";

import { useEffect, useState } from "react";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      useDemoDatabaseStore.persist.rehydrate(),
      useSessionStore.persist.rehydrate(),
      useClockStore.persist.rehydrate(),
    ]).then(() => {
      if (active) setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return hydrated;
}

export function StoreHydrator() {
  useEffect(() => {
    const timer = window.setInterval(
      () => useClockStore.getState().tick(),
      30_000,
    );
    return () => window.clearInterval(timer);
  }, []);
  return null;
}
