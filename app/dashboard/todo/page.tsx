import type { Metadata } from "next";
import KanbanBoard from "@/components/dashboard/todo/KanbanBoard";
import RemindersBell from "@/components/dashboard/reminders/RemindersBell";

export const metadata: Metadata = {
  title: "To-do - DayFlow",
};

export default function TodoPage() {
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">To-do</h1>
          <p className="mt-2 text-muted">
            Drag tasks between columns to track their progress.
          </p>
        </div>
        <div className="hidden lg:block">
          <RemindersBell />
        </div>
      </div>

      <KanbanBoard />
    </div>
  );
}