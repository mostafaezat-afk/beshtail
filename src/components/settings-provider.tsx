import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Area } from "@/lib/constants";

type Settings = {
  area: Area;
  setArea: (area: Area) => void;
  dark: boolean;
  setDark: (dark: boolean) => void;
  simple: boolean;
  setSimple: (simple: boolean) => void;
};

const SettingsContext = createContext<Settings | null>(null);
const STORAGE_KEY = "beshtail-display-settings";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [area, setArea] = useState<Area>("بشتيل");
  const [dark, setDark] = useState(false);
  const [simple, setSimple] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<{ area: Area; dark: boolean; simple: boolean }>;
      if (saved.area) setArea(saved.area);
      if (typeof saved.dark === "boolean") setDark(saved.dark);
      if (typeof saved.simple === "boolean") setSimple(saved.simple);
    } catch { /* Ignore invalid local preferences. */ }
  }, []);

  useEffect(() => {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "ar";
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("simple-mode", simple);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ area, dark, simple }));
  }, [area, dark, simple]);

  const value = useMemo(() => ({ area, setArea, dark, setDark, simple, setSimple }), [area, dark, simple]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside SettingsProvider");
  return context;
}
