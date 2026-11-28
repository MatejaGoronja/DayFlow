import type { Metadata } from "next";
import NotesView from "@/components/dashboard/notes/NotesView";
import RemindersBell from "@/components/dashboard/reminders/RemindersBell";

export const metadata: Metadata = {
  title: "Notes - DayFlow",
};

export default function NotesPage() {
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Notes</h1>
          <p className="mt-2 text-muted">
            Write down ideas, meeting notes and anything you want to remember.
          </p>
        </div>
        <div className="hidden lg:block">
          <RemindersBell />
        </div>
      </div>

      <NotesView />
    </div>
  );
}