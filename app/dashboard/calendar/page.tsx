import type { Metadata } from "next";
import CalendarView from "@/components/dashboard/calendar/CalendarView";
import RemindersBell from "@/components/dashboard/reminders/RemindersBell";

export const metadata: Metadata = {
  title: "Calendar - DayFlow",
};

export default function CalendarPage() {
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Calendar</h1>
          <p className="mt-2 text-muted">
            Plan your events and see your month at a glance.
          </p>
        </div>
        <div className="hidden lg:block">
          <RemindersBell />
        </div>
      </div>

      <CalendarView />
    </div>
  );
}