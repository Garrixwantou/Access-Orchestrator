import React from "react";
import { cn } from "@/lib/utils";

export function StatusBadge({ 
  status, 
  type = "default",
  className
}: { 
  status: string; 
  type?: "user" | "task" | "log" | "platform" | "default";
  className?: string;
}) {
  const getColors = () => {
    switch(type) {
      case "user":
        if (status === "active") return "bg-primary/10 text-primary border-primary/20";
        if (status === "pending") return "bg-amber-500/10 text-amber-500 border-amber-500/20";
        if (status === "offboarded") return "bg-muted text-muted-foreground border-border";
        break;
      case "task":
        if (status === "completed") return "bg-primary/10 text-primary border-primary/20";
        if (status === "running") return "bg-accent/10 text-accent border-accent/20 animate-pulse";
        if (status === "failed") return "bg-destructive/10 text-destructive border-destructive/20";
        if (status === "queued") return "bg-muted text-muted-foreground border-border";
        break;
      case "log":
        if (status === "success") return "text-primary";
        if (status === "info") return "text-accent";
        if (status === "warning") return "text-amber-500";
        if (status === "error") return "text-destructive";
        break;
      case "platform":
        if (status === "active") return "bg-primary/10 text-primary border-primary/20";
        if (status === "inactive") return "bg-destructive/10 text-destructive border-destructive/20";
        break;
    }
    return "bg-muted text-muted-foreground border-border";
  };

  if (type === "log") {
    return <span className={cn("font-mono text-xs uppercase font-semibold", getColors(), className)}>[{status}]</span>;
  }

  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium border uppercase tracking-wider font-mono", getColors(), className)}>
      {status}
    </span>
  );
}
