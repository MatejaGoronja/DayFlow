"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  getInitials,
  resetUserData,
  setAccount,
  useAccount,
  useSettings,
  writeSettings,
  type Settings,
} from "@/components/dashboard/settings/settingsStore";
import { Bell, Check, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const field =
  "w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card title={title} description={description} className="sm:p-6">
      <div className="mt-5 space-y-5">{children}</div>
    </Card>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex w-full rounded-full border border-border bg-surface p-1 sm:inline-flex sm:w-auto"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors sm:flex-none ${
            value === o.value
              ? "bg-primary text-white"
              : "text-muted hover:text-foreground"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({
  title,
  hint,
  children,
  stacked = false,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  stacked?: boolean;
}) {
  return (
    <div
      className={`flex gap-3 ${
        stacked
          ? "flex-col sm:flex-row sm:items-center sm:justify-between"
          : "items-center justify-between"
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <div className={stacked ? "w-full sm:w-auto" : "shrink-0"}>
        {children}
      </div>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-primary" : "bg-border"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-card shadow transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

export default function SettingsView() {
  const stored = useSettings();

  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profileError, setProfileError] = useState("");
  const [saved, setSaved] = useState(false);

  const [password, setPassword] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [passwordMessage, setPasswordMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notificationNote, setNotificationNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [planError, setPlanError] = useState("");

  const router = useRouter();
  const account = useAccount();
  const nameValue = name ?? account?.name ?? "";
  const emailValue = email ?? account?.email ?? "";

  function update(patch: Partial<Settings>) {
    writeSettings({ ...stored, ...patch });
  }

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nameValue.trim().length < 2) {
      setProfileError("Please enter your name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue.trim())) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    setSaving(true);
    try{
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameValue.trim(), email: emailValue.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) {
        setProfileError(data.error ?? "Could not save your profile.");
        return;
      }
      setAccount(data.user);
      setName(null);
      setEmail(null);
      setProfileError("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setProfileError("Could not reach the server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleNotifications(on: boolean) {
    setNotificationNote("");
    if (!on) {
      update({ notifications: false });
      return;
    }
    if (typeof Notification === "undefined") {
      setNotificationNote("Your browser does not support notifications.");
      return;
    }
    const result =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
    if (result === "granted") {
      update({ notifications: true });
    } else {
      setNotificationNote(
        "Permission was denied. Allow notifications in your browser settings.",
      );
    }
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!password.current) {
      setPasswordMessage({ ok: false, text: "Enter your current password." });
    }
    if (password.next.length < 8) {
      setPasswordMessage({
        ok: false,
        text: "New password must be at least 8 characters.",
      });
    }
    if (password.next !== password.confirm) {
      setPasswordMessage({ ok: false, text: "Passwords do not match." });
    } 

    try{
      const res = await fetch("/api/account/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: password.current, next: password.next }),
      });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) {
        setPasswordMessage({ ok: false, text: data.error ?? "Could not update the password."});
        return;
      }
      setPasswordMessage({ ok: true, text: "Password updated." });
      setPassword({ current: "", next: "", confirm: "" });
    } catch {
      setPasswordMessage({ ok: false, text: "Could not reach the server." });
    }
  }

  async function deleteAccount() {
    setConfirmDelete(false);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if(!res.ok) {
        const data = await res.json().catch(() => ({}));
        setProfileError(data.error ?? "Could not delete the account.");
        return;
      }
      resetUserData();
      router.push("/");
      router.refresh();
    } catch {
      setProfileError("Could not reach the server.");
    }
  }

  async function upgrade() {
    setUpgrading(true);
    setPlanError("");
    try {
      const res = await fetch("/api/account/upgrade", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if(!res.ok) {
        setPlanError(data.error ?? "Could not upgrade.");
        return;
      }
      setAccount(data.user);
    } catch {
      setPlanError("Could not reach the server.");
    } finally {
      setUpgrading(false);
    }
  }

  const initials = getInitials(nameValue);

  return (
    <div className="mt-8 space-y-6">
      <Section title="Plan" description="Your current DayFlow plan.">
        <Row title={account?.role === "user" ? "Free plan" : `${account?.role ?? ""} plan`.replace(/^./, (c) => c.toUpperCase())}
          hint={account?.role === "user"
            ? "Up to 50 active tasks, 20 notes, 3 shopping lists, no repeating events."
            : "Repeating events and no limits."
          }
        >
          {account?.role === "user" && (
            <Button onClick={upgrade} disabled={upgrading}>
              {upgrading ? "Upgrading..." : "Upgrade to Pro"}
            </Button>
          )}
        </Row>
        <p className="text-xs text-muted">Demo only: no payment is taken.</p>
        {planError && <p className="text-sm text-red-500">{planError}</p>}
      </Section>
      <Section title="Profile" description="This is how you appear in DayFlow.">
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-white">
              {initials || "?"}
            </span>
            <p className="text-sm text-muted">
              Your initials are generated from your name.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Name
              <input
                type="text"
                value={nameValue}
                onChange={(e) => setName(e.target.value)}
                className={`${field} mt-1.5 font-normal`}
              />
            </label>
            <label className="block text-sm font-semibold">
              Email
              <input
                type="email"
                value={emailValue}
                onChange={(e) => setEmail(e.target.value)}
                className={`${field} mt-1.5 font-normal`}
              />
            </label>
          </div>

          {profileError && (
            <p className="text-sm text-red-500">{profileError}</p>
          )}

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving}>Save profile</Button>
            {saved && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-accent">
                <Check size={16} />
                Saved
              </span>
            )}
          </div>
        </form>
      </Section>

      <Section title="Preferences" description="Formats used across the app.">
        <Row title="Time format" hint="How event times are displayed." stacked>
          <Segmented
            label="Time format"
            value={stored.timeFormat}
            onChange={(timeFormat) => update({ timeFormat })}
            options={[
              { value: "12h", label: "12-hour" },
              { value: "24h", label: "24-hour" },
            ]}
          />
        </Row>
        <Row title="First day of the week" hint="Used in the calendar." stacked>
          <Segmented
            label="First day of the week"
            value={stored.weekStart}
            onChange={(weekStart) => update({ weekStart })}
            options={[
              { value: "mon", label: "Monday" },
              { value: "sun", label: "Sunday" },
            ]}
          />
        </Row>
        <Row title="Currency" hint="Used for shopping lists." stacked>
          <select
            value={stored.currency}
            onChange={(e) => update({ currency: e.target.value })}
            aria-label="Currency"
            className={`${field} w-full sm:w-40`}
          >
            <option value="$">$ Dollar</option>
            <option value="€">€ Euro</option>
            <option value="£">£ Pound</option>
            <option value="RSD">RSD Dinar</option>
          </select>
        </Row>
      </Section>

      <Section
        title="Notifications"
        description="Get alerted when a reminder is due."
      >
        <Row
          title="Browser notifications"
          hint="Works while DayFlow is open in a tab, even in the background."
        >
          <Switch
            label="Browser notifications"
            checked={stored.notifications}
            onChange={toggleNotifications}
          />
        </Row>
        {notificationNote && (
          <p className="flex items-center gap-2 text-sm text-red-500">
            <Bell size={14} />
            {notificationNote}
          </p>
        )}
        <Row
          title="Default reminder for new events"
          hint="You can still change it per event."
          stacked
        >
          <select
            value={stored.defaultRemind}
            onChange={(e) => update({ defaultRemind: e.target.value })}
            aria-label="Default reminder"
            className={`${field} w-full sm:w-52`}
          >
            <option value="none">No reminder</option>
            <option value="at">At time of event</option>
            <option value="10m">10 minutes before</option>
            <option value="1h">1 hour before</option>
            <option value="1d">1 day before</option>
          </select>
        </Row>
      </Section>

      <Section title="Appearance" description="Choose how DayFlow looks.">
        <Row
          title="Theme"
          hint="Dark mode is coming soon, your choice is saved."
          stacked
        >
          <Segmented
            label="Theme"
            value={stored.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: "light", label: "Light", icon: <Sun size={15} /> },
              { value: "dark", label: "Dark", icon: <Moon size={15} /> },
              { value: "system", label: "System", icon: <Monitor size={15} /> },
            ]}
          />
        </Row>
      </Section>

      <Section title="Password" description="Use at least 8 characters.">
        <form onSubmit={changePassword} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["current", "Current password", "current-password"],
                ["next", "New password", "new-password"],
                ["confirm", "Confirm new password", "new-password"],
              ] as const
            ).map(([key, label, autoComplete]) => (
              <label key={key} className="block text-sm font-semibold">
                {label}
                <input
                  type="password"
                  autoComplete={autoComplete}
                  value={password[key]}
                  onChange={(e) => {
                    setPassword({ ...password, [key]: e.target.value });
                    setPasswordMessage(null);
                  }}
                  className={`${field} mt-1.5 font-normal`}
                />
              </label>
            ))}
          </div>

          {passwordMessage && (
            <p
              className={`text-sm ${passwordMessage.ok ? "font-semibold text-accent" : "text-red-500"}`}
            >
              {passwordMessage.text}
            </p>
          )}

          <Button type="submit" variant="secondary">
            Update password
          </Button>
        </form>
      </Section>

      <section className="rounded-2xl border border-red-200 bg-red-50/50 dark:border-red-500/30 dark:bg-red-500/10 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-red-600">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">
          Deleting your account removes all your events, tasks, notes and lists.
          This cannot be undone.
        </p>

        <button type="button" onClick={() => setConfirmDelete(true)} className="mt-4 flex items-center gap-2 rounded-lg border border-red-300 bg-card px-4 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-500/15">
          <Trash2 size={16} />
          Delete account
        </button>

        <ConfirmDialog open={confirmDelete} title="Delete your account?" description="All your events, tasks, notes and lists will be permanently removed." confirmLabel="Yes, delete my account" onConfirm={deleteAccount} onCancel={() => setConfirmDelete(false)} />
      </section>
    </div>
  );
}
