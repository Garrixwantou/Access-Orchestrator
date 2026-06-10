import React from "react";
import { Link } from "wouter";
import { useListTasks, getListTasksQueryKey } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/status-badge";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { Terminal, ArrowRight, Activity } from "lucide-react";

export function TasksList() {
  const { data: tasks, isLoading } = useListTasks({
    query: { queryKey: getListTasksQueryKey(), refetchInterval: 5000 }
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground font-mono">LOADING_WORKFLOWS...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Automation Tasks</h2>
          <p className="text-sm text-muted-foreground">Live tracking of RPA workflow executions.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-accent/10 border border-accent/20 text-accent text-xs font-mono">
          <Activity className="w-3 h-3 animate-pulse" />
          AUTO_POLLING_ENABLED
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tasks?.map((task) => (
          <Link key={task.id} href={`/tasks/${task.id}`}>
            <div className="group bg-card border border-border p-5 rounded-lg hover:border-primary/50 transition-all cursor-pointer hover:shadow-[0_0_20px_rgba(16,185,129,0.05)] h-full flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <span className="font-mono text-sm font-semibold uppercase tracking-wider text-foreground">
                      {task.type}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">Target: {task.userName}</div>
                </div>
                <StatusBadge status={task.status} type="task" />
              </div>

              <div className="mt-auto space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono text-muted-foreground">
                    <span>PROGRESS</span>
                    <span>{task.platformsDone} / {task.platformsTotal}</span>
                  </div>
                  <Progress 
                    value={(task.platformsDone / task.platformsTotal) * 100} 
                    className="h-1.5 bg-muted"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground font-mono pt-4 border-t border-border">
                  <span>{format(new Date(task.createdAt), "HH:mm:ss")}</span>
                  <div className="flex items-center gap-1 group-hover:text-primary transition-colors">
                    VIEW_LOGS <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </div>
            </div>
          </Link>
        ))}
        {tasks?.length === 0 && (
          <div className="col-span-full p-12 text-center border border-dashed border-border rounded-lg bg-card/50">
            <p className="text-muted-foreground font-mono">NO_ACTIVE_TASKS</p>
          </div>
        )}
      </div>
    </div>
  );
}
