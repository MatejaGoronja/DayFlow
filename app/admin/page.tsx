import AdminView from "@/components/admin/AdminView";

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-extrabold tracking-tight">Admin</h1>
      <p className="mt-2 text-muted">Manage users and see how DayFlow is used.</p>

      <AdminView />
    </div>
  );
}