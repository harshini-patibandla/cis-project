import React from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Server, 
  ShieldAlert, 
  Bell,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Systems", href: "/systems", icon: Server },
    { name: "Patches", href: "/patches", icon: ShieldAlert },
    { name: "Alerts", href: "/alerts", icon: Bell },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-foreground dark">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-r border-border bg-card flex flex-col flex-shrink-0">
        <div className="border-b border-border px-6 py-3">
          <div className="flex items-center mb-1">
            <Activity className="h-5 w-5 text-primary mr-2" />
            <h1 className="text-base font-bold tracking-tight text-primary">PATCH<span className="text-foreground">CMD</span></h1>
          </div>
          <div className="text-xs text-muted-foreground leading-tight">
            <span className="font-medium text-primary/70">Section 1</span>
            <span className="mx-1.5 text-border">|</span>
            <span className="font-medium text-primary/70">Team 12</span>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 mt-2 px-2">
            Main Menu
          </div>
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors group",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon
                  className={cn(
                    "mr-3 h-5 w-5 flex-shrink-0 transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-border">
          <div className="flex items-center text-sm text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
            System Online
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
