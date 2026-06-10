import React from "react";
import { Link, useLocation } from "wouter";
import { Activity, Users, LayoutDashboard, Layers, UserPlus, Server } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHealthCheck, getHealthCheckQueryKey } from "@workspace/api-client-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: health } = useHealthCheck({ query: { queryKey: getHealthCheckQueryKey() } });

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/users", label: "Users", icon: Users },
    { href: "/tasks", label: "Tasks", icon: Activity },
    { href: "/platforms", label: "Platforms", icon: Server },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2 text-primary">
            <Layers className="w-6 h-6" />
            <span className="font-bold font-mono tracking-tight text-lg">RPA_CTRL</span>
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={cn("w-2 h-2 rounded-full", health?.status === "ok" ? "bg-primary animate-pulse" : "bg-destructive")} />
              <span className="text-xs text-muted-foreground font-mono">SYS_STATUS</span>
            </div>
            <span className="text-xs text-muted-foreground font-mono">{health?.status === "ok" ? "ONLINE" : "OFFLINE"}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-sm font-mono text-muted-foreground uppercase tracking-wider">
              {location === "/" ? "OVERVIEW" : location.slice(1).replace("/", " / ").toUpperCase()}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/users/new" className="bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium px-4 py-2 rounded-md flex items-center gap-2 transition-colors">
              <UserPlus className="w-4 h-4" />
              Onboard User
            </Link>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
