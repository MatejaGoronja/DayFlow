import type { Metadata } from "next";
import TodayView from "@/components/dashboard/today/TodayView";

export const metadata: Metadata = {
  title: "Today - DayFlow",
};

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <TodayView />
    </div>
  );
}