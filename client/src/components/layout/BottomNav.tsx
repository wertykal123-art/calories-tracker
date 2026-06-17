import { NavLink } from "react-router-dom";
import { CalendarDays, LayoutDashboard, LineChart, Settings } from "lucide-react";
import { cn } from "../ui/cn";
import { t } from "../../lib/strings";

const tabs = [
  { to: "/", label: t.nav.home, icon: LayoutDashboard, end: true },
  { to: "/plan", label: t.nav.plan, icon: CalendarDays, end: false },
  { to: "/metrics", label: t.nav.metrics, icon: LineChart, end: false },
  { to: "/settings", label: t.nav.settings, icon: Settings, end: false },
];

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pb-safe pt-1.5">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition",
                isActive ? "text-accent" : "text-muted hover:text-text",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={22} className={isActive ? "drop-shadow-[0_0_6px_rgba(194,240,74,0.4)]" : ""} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
