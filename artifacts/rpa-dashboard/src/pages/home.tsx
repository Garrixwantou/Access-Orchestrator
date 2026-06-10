import React from "react";
import { useGetDashboardStats, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { Users, Activity, CheckCircle2, XCircle, Clock } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats({
    query: { queryKey: getGetDashboardStatsQueryKey() }
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground font-mono">LOADING_TELEMETRY...</div>;
  }

  if (!stats) return null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users Managed" value={stats.totalUsers} icon={Users} trend={`${stats.activeUsers} active`} />
        <StatCard title="Active Workflows" value={stats.runningTasks} icon={Activity} color="text-accent" className="ring-1 ring-accent/30 shadow-[0_0_15px_rgba(14,165,233,0.15)]" />
        <StatCard title="Completed Tasks" value={stats.completedTasks} icon={CheckCircle2} color="text-primary" />
        <StatCard title="Failed Tasks" value={stats.failedTasks} icon={XCircle} color="text-destructive" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-mono font-semibold tracking-tight">LIVE_FEED</h3>
            <div className="flex items-center gap-2 text-xs font-mono text-primary animate-pulse">
              <span className="w-2 h-2 rounded-full bg-primary block"></span>
              STREAMING
            </div>
          </div>
          
          <div className="bg-[#02040a] border border-border rounded-lg p-4 h-[500px] overflow-y-auto terminal-scroll font-mono text-sm space-y-3">
            {stats.recentActivity.map((log) => (
              <div key={log.id} className="flex items-start gap-3 hover:bg-white/[0.02] p-1 -mx-1 rounded transition-colors">
                <span className="text-muted-foreground shrink-0 w-20">{format(new Date(log.createdAt), "HH:mm:ss")}</span>
                <StatusBadge status={log.level} type="log" className="shrink-0 w-24" />
                <span className="text-muted-foreground shrink-0 w-24">[{log.platform}]</span>
                <span className="text-foreground break-all">{log.message}</span>
              </div>
            ))}
            {stats.recentActivity.length === 0 && (
              <div className="text-muted-foreground">No recent activity detected.</div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-mono font-semibold tracking-tight">SYSTEM_OVERVIEW</h3>
          <div className="bg-card border border-border rounded-lg p-6 space-y-6">
            <div>
              <div className="text-sm text-muted-foreground mb-2">User Distribution</div>
              <div className="flex h-2 rounded-full overflow-hidden">
                <div style={{ width: `${(stats.activeUsers / stats.totalUsers) * 100}%` }} className="bg-primary" />
                <div style={{ width: `${(stats.offboardedUsers / stats.totalUsers) * 100}%` }} className="bg-muted" />
              </div>
              <div className="flex justify-between text-xs mt-2 text-muted-foreground font-mono">
                <span>ACTIVE: {stats.activeUsers}</span>
                <span>OFFBOARDED: {stats.offboardedUsers}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">Quick Actions</div>
              <button className="w-full flex items-center justify-between p-3 rounded bg-secondary hover:bg-secondary/80 border border-border transition-colors text-sm font-medium">
                <span>Run System Audit</span>
                <Activity className="w-4 h-4 text-muted-foreground" />
              </button>
              <button className="w-full flex items-center justify-between p-3 rounded bg-secondary hover:bg-secondary/80 border border-border transition-colors text-sm font-medium">
                <span>View All Logs</span>
                <Clock className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, color = "text-muted-foreground", className = "" }: any) {
  return (
    <div className={cn("bg-card border border-border p-6 rounded-lg", className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-mono font-bold">{value}</p>
        </div>
        <div className={cn("p-3 rounded-md bg-secondary", color)}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {trend && <p className="text-xs text-muted-foreground mt-4 font-mono">{trend}</p>}
    </div>
  );
}
