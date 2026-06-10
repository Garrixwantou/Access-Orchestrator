import React, { useEffect } from "react";
import { useRoute } from "wouter";
import { useGetTask, getGetTaskQueryKey, useListLogs, getListLogsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/status-badge";
import { Progress } from "@/components/ui/progress";
import { Terminal, Activity, CheckCircle, Clock } from "lucide-react";
import { format } from "date-fns";

export function TaskDetail() {
  const [, params] = useRoute("/tasks/:id");
  const taskId = params?.id ? parseInt(params.id, 10) : null;
  const queryClient = useQueryClient();

  const { data: task, isLoading: isTaskLoading } = useGetTask(
    taskId!, 
    { query: { enabled: !!taskId, queryKey: getGetTaskQueryKey(taskId!) } }
  );

  const { data: logs, isLoading: isLogsLoading } = useListLogs(
    { taskId: taskId! },
    { query: { enabled: !!taskId, queryKey: getListLogsQueryKey({ taskId: taskId! }) } }
  );

  const isRunning = task?.status === "running" || task?.status === "queued";

  useEffect(() => {
    if (!taskId || !isRunning) return;

    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(taskId) });
      queryClient.invalidateQueries({ queryKey: getListLogsQueryKey({ taskId }) });
    }, 2000);

    return () => clearInterval(interval);
  }, [taskId, isRunning, queryClient]);

  // Auto-scroll logs
  const logsEndRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  if (isTaskLoading) {
    return <div className="p-8 text-center text-muted-foreground font-mono">ESTABLISHING_CONNECTION...</div>;
  }

  if (!task) return <div className="p-8 text-center">Task not found</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6 h-full flex flex-col">
      <div className="flex items-start justify-between shrink-0 bg-card border border-border p-6 rounded-lg">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight uppercase">{task.type}</h2>
            <StatusBadge status={task.status} type="task" />
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono">
            <span className="flex items-center gap-1"><Terminal className="w-4 h-4" /> ID: {task.id}</span>
            <span className="flex items-center gap-1">Target: {task.userName}</span>
            <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {format(new Date(task.createdAt), "yyyy-MM-dd HH:mm:ss")}</span>
          </div>
        </div>

        <div className="text-right space-y-2 min-w-[200px]">
          <div className="flex justify-between text-xs font-mono text-muted-foreground">
            <span>PLATFORMS_SYNCED</span>
            <span>{task.platformsDone} / {task.platformsTotal}</span>
          </div>
          <Progress 
            value={(task.platformsDone / task.platformsTotal) * 100} 
            className="h-2 bg-muted"
          />
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-[400px] bg-[#02040a] border border-border rounded-lg overflow-hidden shadow-2xl relative">
        <div className="h-10 border-b border-white/10 bg-white/5 flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-primary" />
            <span className="text-xs font-mono text-muted-foreground">Live Telemetry Stream</span>
          </div>
          {isRunning ? (
            <div className="flex items-center gap-2 text-xs font-mono text-accent animate-pulse">
              <Activity className="w-3 h-3" />
              RECEIVING
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-mono text-primary">
              <CheckCircle className="w-3 h-3" />
              TERMINATED
            </div>
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto terminal-scroll p-4 font-mono text-sm space-y-2">
          {logs?.map((log) => (
            <div key={log.id} className="flex gap-4 hover:bg-white/[0.02] p-1 -mx-1 rounded transition-colors group">
              <span className="text-muted-foreground/50 w-24 shrink-0">
                {format(new Date(log.createdAt), "HH:mm:ss.SSS")}
              </span>
              <StatusBadge status={log.level} type="log" className="w-20 shrink-0" />
              <span className="text-primary/70 w-28 shrink-0">[{log.platform}]</span>
              <span className="text-muted-foreground/80 w-32 shrink-0">{log.action}</span>
              <span className="text-foreground flex-1 break-all">{log.message}</span>
            </div>
          ))}
          {(!logs || logs.length === 0) && !isLogsLoading && (
            <div className="text-muted-foreground italic">Waiting for initial telemetry...</div>
          )}
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  );
}
