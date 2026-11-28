import { createJSONStorage } from "zustand/middleware";

const serverStorage = {
  getItem: (_name: string) => null,
  setItem: (_name: string, _value: string) => undefined,
  removeItem: (_name: string) => undefined,
};

export const persistedJsonStorage = createJSONStorage(() =>
  typeof window === "undefined" ? serverStorage : window.localStorage,
);
