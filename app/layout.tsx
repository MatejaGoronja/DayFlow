import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "DayFlow - Organize your time",
  description: "To-do lists, calendar, notes and reminders, all in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                document.documentElement.classList.add("no-transitions");
                window.addEventListener("load", function () {
                  setTimeout(function () {
                    document.documentElement.classList.remove("no-transitions");
                  }, 100);
                });

                if (location.pathname.indexOf("/dashboard") === 0 || location.pathname.indexOf("/admin") === 0) {
                  var s = JSON.parse(localStorage.getItem("dayflow-settings") || "{}");
                  var t = s.theme || "light";
                  var dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
                  if (dark) document.documentElement.classList.add("dark");
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
