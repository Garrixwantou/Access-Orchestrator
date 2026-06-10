import React from "react";
import { useListPlatforms, getListPlatformsQueryKey } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/status-badge";
import { Server, ExternalLink, ShieldAlert } from "lucide-react";

export function PlatformsList() {
  const { data: platforms, isLoading } = useListPlatforms({
    query: { queryKey: getListPlatformsQueryKey() }
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground font-mono">SCANNING_INTEGRATIONS...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Connected Platforms</h2>
          <p className="text-sm text-muted-foreground">Manage RPA integration endpoints and their statuses.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {platforms?.map((platform) => (
          <div key={platform.id} className="bg-card border border-border rounded-lg overflow-hidden group">
            <div className="p-6 border-b border-border space-y-4">
              <div className="flex justify-between items-start">
                <div className="p-3 bg-secondary rounded-md text-primary group-hover:scale-110 transition-transform">
                  <Server className="w-6 h-6" />
                </div>
                <StatusBadge status={platform.status} type="platform" />
              </div>
              
              <div>
                <h3 className="text-lg font-semibold tracking-tight">{platform.name}</h3>
                <p className="text-sm text-muted-foreground font-mono mt-1 uppercase text-xs tracking-wider">{platform.type}</p>
              </div>
              
              <p className="text-sm text-muted-foreground leading-relaxed h-10">
                {platform.description}
              </p>
            </div>
            
            <div className="p-4 bg-muted/30 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-muted-foreground font-mono text-xs truncate max-w-[200px]">
                <ShieldAlert className="w-3 h-3" />
                {platform.url.replace('https://', '')}
              </div>
              <a href={platform.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                API_DOCS <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
