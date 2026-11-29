"use client";

import { useEffect } from "react";
import { useSettings } from "./settingsStore";

export default function ThemeApplier() {
  const { theme } = useSettings();

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function apply() {
      const dark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
    }

    apply();
    media.addEventListener("change", apply);
    return () => {
      media.removeEventListener("change", apply);
      document.documentElement.classList.remove("dark");
    };
  }, [theme]);

  return null;
}