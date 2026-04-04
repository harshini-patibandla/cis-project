import { useGetDashboardSummary, useGetRiskDistribution, useGetHighRiskSystems, useGetPatchCompliance } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { ShieldAlert, Server, Bell, CheckCircle, TrendingUp, AlertTriangle, Activity, Clock } from "lucide-react";

function StatCard({ title, value, icon: Icon, sub, color }: { title: string; value: string | number; icon: React.ElementType; sub?: string; color?: string }) {
  return (
    <Card className="border-border">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{title}</p>
            <p className={`text-3xl font-bold ${color || "text-foreground"}`}>{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className={`p-3 rounded-lg ${color ? "bg-current/10" : "bg-primary/10"}`}>
            <Icon className={`h-6 w-6 ${color || "text-primary"}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#22c55e",
};

export function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: riskDist } = useGetRiskDistribution();
  const { data: highRisk } = useGetHighRiskSystems();
  const { data: compliance } = useGetPatchCompliance();

  if (summaryLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Activity className="h-5 w-5 animate-spin" />
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Security Dashboard</h2>
        <p className="text-muted-foreground text-sm mt-1">Real-time patch status and risk analysis overview</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Systems" value={summary?.totalSystems ?? 0} icon={Server} sub="In inventory" />
        <StatCard title="Outdated Systems" value={summary?.outdatedSystems ?? 0} icon={AlertTriangle} sub="Need patching" color="text-amber-400" />
        <StatCard title="Critical Alerts" value={summary?.criticalAlerts ?? 0} icon={Bell} sub="Unresolved" color="text-red-400" />
        <StatCard title="Compliance Rate" value={`${summary?.complianceRate ?? 0}%`} icon={CheckCircle} sub="Up to date" color="text-green-400" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Avg Risk Score" value={summary?.averageRiskScore ?? 0} icon={TrendingUp} sub="Out of 100" color="text-orange-400" />
        <StatCard title="High Risk Systems" value={summary?.highRiskCount ?? 0} icon={ShieldAlert} sub="Immediate attention" color="text-red-400" />
        <StatCard title="Pending Patches" value={summary?.pendingPatches ?? 0} icon={Clock} sub="Awaiting application" color="text-amber-400" />
        <StatCard title="Applied Today" value={summary?.patchesAppliedToday ?? 0} icon={CheckCircle} sub="Patches today" color="text-green-400" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {riskDist && riskDist.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={riskDist} cx="50%" cy="50%" outerRadius={90} dataKey="count" nameKey="level" label={({ level, count }) => `${level}: ${count}`}>
                    {riskDist.map((entry, index) => (
                      <Cell key={index} fill={SEVERITY_COLORS[entry.level] || "#6b7280"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "hsl(222 47% 10%)", border: "1px solid hsl(217 32% 17%)", borderRadius: "8px" }} labelStyle={{ color: "#e2e8f0" }} />
                  <Legend wrapperStyle={{ color: "#94a3b8", fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center text-muted-foreground text-sm">No data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Patch Compliance (7 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {compliance && compliance.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={compliance}>
                  <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(222 47% 10%)", border: "1px solid hsl(217 32% 17%)", borderRadius: "8px" }} labelStyle={{ color: "#e2e8f0" }} />
                  <Legend wrapperStyle={{ color: "#94a3b8", fontSize: "12px" }} />
                  <Bar dataKey="applied" fill="#22c55e" name="Applied" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="pending" fill="#eab308" name="Pending" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="failed" fill="#ef4444" name="Failed" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center text-muted-foreground text-sm">No compliance data</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* High Risk Systems */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-red-400" />
            High Risk Systems — Predicted Breach Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          {highRisk && highRisk.length > 0 ? (
            <div className="space-y-3">
              {highRisk.map((sys) => (
                <div key={sys.id} className="flex items-start justify-between p-4 rounded-lg bg-background border border-border hover:border-primary/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-foreground text-sm">{sys.name}</span>
                      <RiskBadge level={sys.riskLevel} />
                    </div>
                    <p className="text-xs text-muted-foreground">{sys.predictedRisk}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>{sys.pendingPatches} pending patches</span>
                      {sys.daysSinceLastPatch != null && <span>{sys.daysSinceLastPatch} days since last patch</span>}
                    </div>
                  </div>
                  <div className="ml-4 flex flex-col items-end">
                    <div className="text-2xl font-bold" style={{ color: getRiskColor(sys.riskScore) }}>{sys.riskScore}</div>
                    <div className="text-xs text-muted-foreground">risk score</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-muted-foreground text-sm">No high-risk systems detected</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function RiskBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    critical: "bg-red-500/20 text-red-400 border-red-500/30",
    high: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    low: "bg-green-500/20 text-green-400 border-green-500/30",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${colors[level] || colors.low}`}>
      {level.toUpperCase()}
    </span>
  );
}

function getRiskColor(score: number): string {
  if (score >= 80) return "#ef4444";
  if (score >= 60) return "#f97316";
  if (score >= 30) return "#eab308";
  return "#22c55e";
}
