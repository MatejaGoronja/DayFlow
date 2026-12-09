"use client";

import { useEffect, useSyncExternalStore } from "react";

export type TimeFormat = "12h" | "24h";
export type WeekStart = "mon" | "sun";
export type Theme = "light" | "dark" | "system";

export type Settings = {
  timeFormat: TimeFormat;
  weekStart: WeekStart;
  currency: string;
  notifications: boolean;
  defaultRemind: string;
  theme: Theme;
};

export const defaults: Settings = {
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
let synced = false;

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

function notify() {
  listeners.forEach((l) => l());
}

function saveLocal(next: Settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notify();
}

function pick(s: Settings): Settings {
  return {
    timeFormat: s.timeFormat,
    weekStart: s.weekStart,
    currency: s.currency,
    notifications: s.notifications,
    defaultRemind: s.defaultRemind,
    theme: s.theme,
  };
}

export function writeSettings(next: Settings) {
  const clean = pick(next);
  saveLocal(clean);
  fetch("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clean),
  }).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

export function useSettings() {
  const value = useSyncExternalStore(subscribe, read, () => defaults);

  useEffect(() => {
    if(synced) return;
    synced = true;
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if(data?.settings) saveLocal({ ...defaults, ...pick(data.settings) });
      })
      .catch(() => {
        synced = false;
      });
  }, []);

  return value;
}

export type Account = { id: string; name: string; email: string; role: string };

let account: Account | null = null;
let accountLoading = false;
let accountListeners: (() => void)[] = [];

function notifyAccount() {
  accountListeners.forEach((l) => l());
}

function subscribeAccount(listener: () => void) {
  accountListeners.push(listener);
  return () => {
    accountListeners = accountListeners.filter((l) => l !== listener);
  };
}

export function setAccount(next: Account | null){
  account = next;
  notifyAccount();
}

export function useAccount() {
  const value = useSyncExternalStore(subscribeAccount, () => account, () => null);

  useEffect(() => {
    if(account || accountLoading) return;
    accountLoading = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAccount(data?.user ?? null))
      .catch(() => setAccount(null))
      .finally(() => {
        accountLoading = false;
      });
  }, []);

  return value;
}

export function resetUserData() {
  synced = false;
  cachedRaw = null;
  cachedValue = defaults;
  localStorage.removeItem(STORAGE_KEY);
  notify();
  setAccount(null);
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