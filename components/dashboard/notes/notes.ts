export type NoteColor = "white" | "indigo" | "teal" | "amber" | "rose";

export type Note = {
  id: string;
  title: string;
  body: string;
  color: NoteColor;
  pinned: boolean;
  updated: number; 
};

export type NoteInput = Pick<Note, "title" | "body" | "color">;

export const colorOrder: NoteColor[] = ["white", "indigo", "teal", "amber", "rose"];

export const colors: Record<NoteColor, { label: string; card: string; dot: string }> = {
  white: { label: "White", card: "border-border bg-card", dot: "bg-card border border-border" },
  indigo: { label: "Indigo", card: "border-primary/20 bg-primary-soft", dot: "bg-primary" },
  teal: { label: "Teal", card: "border-accent/20 bg-accent/10", dot: "bg-accent" },
  amber: { label: "Amber", card: "border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/15", dot: "bg-amber-400" },
  rose: { label: "Rose", card: "border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/15", dot: "bg-rose-400" },
};

export const initialNotes: Note[] = [
  {
    id: "n1",
    title: "Project ideas",
    body: "Calendar with recurring events\nKanban to-do board\nShopping lists with a product catalog\nPomodoro timer on the Today page",
    color: "indigo",
    pinned: true,
    updated: Date.UTC(2026, 10, 27),
  },
  {
    id: "n2",
    title: "Meeting notes",
    body: "Ask the professor about the database requirement.\nPrepare the documentation template.\nCheck how many commits are needed (at least 10).",
    color: "white",
    pinned: false,
    updated: Date.UTC(2026, 10, 26),
  },
  {
    id: "n3",
    title: "Gift ideas",
    body: "Book for mom\nHeadphones for brother\nPlant for the office",
    color: "teal",
    pinned: false,
    updated: Date.UTC(2026, 10, 24),
  },
  {
    id: "n4",
    title: "Study plan",
    body: "Monday: Internet technologies\nWednesday: Databases\nFriday: Project work",
    color: "amber",
    pinned: false,
    updated: Date.UTC(2026, 10, 22),
  },
];

export function formatUpdated(timestamp: number) {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}