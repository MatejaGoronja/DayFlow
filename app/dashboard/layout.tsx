import type { Metadata } from "next";
import Sidebar from "@/components/dashboard/Sidebar";
import DueToast from "@/components/dashboard/reminders/DueToast";
import { DashboardProvider } from "@/components/dashboard/store/DashboardProvider";
import ThemeApplier from "@/components/dashboard/settings/ThemeApplier";

export const metadata: Metadata = {
  title: "Dashboard - DayFlow",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardProvider>
      <ThemeApplier />
      <div className="min-h-screen bg-surface lg:flex">
        <Sidebar />
        <main className="min-w-0 flex-1 p-6 lg:py-10 lg:pl-4 lg:pr-10">
          {children}
        </main>
      </div>
      <DueToast />
    </DashboardProvider>
  );
}
