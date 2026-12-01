"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type TimeFormat = "12h" | "24h";
export type WeekStart = "mon" | "sun";
export type Theme = "light" | "dark" | "system";

export type Settings = {
  name: string;
  email: string;
  timeFormat: TimeFormat;
  weekStart: WeekStart;
  currency: string;
  notifications: boolean;
  defaultRemind: string;
  theme: Theme;
};

export const defaults: Settings = {
  name: "Mateja Goronja",
  email: "mateja@example.com",
  timeFormat: "12h",
  weekStart: "mon",
  currency: "$",
  notifications: false,
  defaultRemind: "none",
  theme: "light",
};

const STORAGE_KEY = "dayflow-settings";

let listeners: (() => void)[] = [];
let cachedRaw: string | null = null;
let cachedValue: Settings = defaults;

function read(): Settings {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedValue = raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
      cachedValue = defaults;
    }
  }
  return cachedValue;
}

export function writeSettings(next: Settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

export function useSettings() {
  return useSyncExternalStore(subscribe, read, () => defaults);
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export type Account = { id: string; name: string; email: string; role: string };

export function useAccount() {
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAccount(data?.user ?? null))
      .catch(() => setAccount(null));
  }, []);

  return account;
}