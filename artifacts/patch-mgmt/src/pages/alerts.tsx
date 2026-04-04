import { useState } from "react";
import { useListAlerts, useResolveAlert, getListAlertsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Bell, ShieldCheck, AlertTriangle, AlertOctagon, Info, CheckCircle } from "lucide-react";

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; border: string; icon: React.ElementType; label: string }> = {
  critical: { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/30", icon: AlertOctagon, label: "Critical" },
  high: { color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/30", icon: AlertTriangle, label: "High" },
  medium: { color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/30", icon: Bell, label: "Medium" },
  low: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/30", icon: Info, label: "Low" },
};

export function Alerts() {
  const [severityFilter, setSeverityFilter] = useState("all");
  const [showResolved, setShowResolved] = useState("false");

  const { data: alerts, isLoading } = useListAlerts({
    severity: severityFilter !== "all" ? severityFilter : undefined,
    resolved: showResolved,
  });

  const resolveAlert = useResolveAlert();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleResolve = async (id: number, title: string) => {
    await resolveAlert.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
    toast({ title: `Alert resolved: ${title}` });
  };

  const criticalCount = (alerts ?? []).filter(a => a.severity === "critical" && !a.resolved).length;
  const highCount = (alerts ?? []).filter(a => a.severity === "high" && !a.resolved).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Alert Center</h2>
        <p className="text-muted-foreground text-sm mt-1">Monitor and resolve security alerts by severity</p>
      </div>

      {/* Summary chips */}
      <div className="flex items-center gap-3">
        {criticalCount > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium">
            <AlertOctagon className="h-4 w-4" /> {criticalCount} Critical
          </div>
        )}
        {highCount > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-400 text-sm font-medium">
            <AlertTriangle className="h-4 w-4" /> {highCount} High
          </div>
        )}
        {criticalCount === 0 && highCount === 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-sm font-medium">
            <ShieldCheck className="h-4 w-4" /> No critical or high alerts
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severities</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={showResolved} onValueChange={setShowResolved}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="false">Active Alerts</SelectItem>
            <SelectItem value="true">Resolved</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-muted-foreground text-sm">Loading alerts...</div>
      ) : !alerts || alerts.length === 0 ? (
        <Card className="border-border">
          <CardContent className="p-12 text-center">
            <ShieldCheck className="h-12 w-12 mx-auto text-green-400 mb-4" />
            <p className="text-foreground font-medium">No alerts found</p>
            <p className="text-muted-foreground text-sm mt-1">
              {showResolved === "false" ? "All systems are operating without active alerts" : "No resolved alerts to show"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Group by severity */}
          {["critical", "high", "medium", "low"].map(severity => {
            const severityAlerts = alerts.filter(a => a.severity === severity);
            if (severityAlerts.length === 0) return null;
            const cfg = SEVERITY_CONFIG[severity];
            const Icon = cfg.icon;

            return (
              <div key={severity}>
                <div className={`flex items-center gap-2 px-3 py-2 rounded-t-lg ${cfg.bg} border ${cfg.border} ${cfg.color} text-xs font-semibold uppercase tracking-wider`}>
                  <Icon className="h-3.5 w-3.5" />
                  {cfg.label} ({severityAlerts.length})
                </div>
                <Card className={`rounded-t-none border-t-0 border ${cfg.border}`}>
                  <CardContent className="p-0">
                    {severityAlerts.map((alert, i) => (
                      <div key={alert.id} className={`flex items-start justify-between p-4 ${i < severityAlerts.length - 1 ? "border-b border-border/50" : ""} hover:bg-muted/20 transition-colors`}>
                        <div className="flex-1 min-w-0 mr-4">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-foreground text-sm">{alert.title}</span>
                            {alert.resolved && (
                              <span className="flex items-center gap-1 text-green-400 text-xs">
                                <CheckCircle className="h-3 w-3" /> Resolved
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{alert.message}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span>System: <span className="text-foreground">{alert.systemName ?? "Unknown"}</span></span>
                            <span>{new Date(alert.createdAt).toLocaleDateString()}</span>
                            {alert.resolved && alert.resolvedAt && (
                              <span>Resolved: {new Date(alert.resolvedAt).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                        {!alert.resolved && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResolve(alert.id, alert.title)}
                            disabled={resolveAlert.isPending}
                            className="flex-shrink-0 text-green-400 border-green-500/30 hover:bg-green-500/10 hover:text-green-300"
                          >
                            <CheckCircle className="h-3.5 w-3.5 mr-1" /> Resolve
                          </Button>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
