import type { Metadata } from "next";
import SettingsView from "@/components/dashboard/settings/SettingsView";
import RemindersBell from "@/components/dashboard/reminders/RemindersBell";

export const metadata: Metadata = {
  title: "Settings - DayFlow",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
          <p className="mt-2 text-muted">
            Manage your profile, preferences and notifications.
          </p>
        </div>
        <div className="hidden lg:block">
          <RemindersBell />
        </div>
      </div>

      <SettingsView />
    </div>
  );
}