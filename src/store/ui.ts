"use client";

import { create } from "zustand";

interface UiStore {
  devToolsOpen: boolean;
  setDevToolsOpen: (open: boolean) => void;
  toggleDevTools: () => void;
}

export const useUiStore = create<UiStore>((set) => ({
  devToolsOpen: false,
  setDevToolsOpen: (open) => set({ devToolsOpen: open }),
  toggleDevTools: () => set((state) => ({ devToolsOpen: !state.devToolsOpen })),
}));
