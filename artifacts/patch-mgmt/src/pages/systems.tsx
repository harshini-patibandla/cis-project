import { useState } from "react";
import { useListSystems, useCreateSystem, useUpdateSystem, useDeleteSystem, getListSystemsQueryKey } from "@workspace/api-client-react";
import type { System, CreateSystemBody, UpdateSystemBody } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, Server, AlertTriangle, CheckCircle } from "lucide-react";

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

function SystemForm({ initial, onSubmit, onCancel, loading }: {
  initial?: Partial<System>;
  onSubmit: (data: CreateSystemBody | UpdateSystemBody) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    category: initial?.category ?? "Server",
    ipAddress: initial?.ipAddress ?? "",
    os: initial?.os ?? "",
    currentVersion: initial?.currentVersion ?? "",
    latestVersion: initial?.latestVersion ?? "",
    lastPatchedAt: initial?.lastPatchedAt ? initial.lastPatchedAt.split("T")[0] : "",
    notes: initial?.notes ?? "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name: form.name,
      category: form.category,
      ipAddress: form.ipAddress || null,
      os: form.os,
      currentVersion: form.currentVersion,
      latestVersion: form.latestVersion,
      lastPatchedAt: form.lastPatchedAt ? new Date(form.lastPatchedAt).toISOString() : null,
      notes: form.notes || null,
    } as CreateSystemBody);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">System Name</Label>
          <Input id="name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required placeholder="e.g. Web Server 01" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="category">Category</Label>
          <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["Server", "Workstation", "Database", "Network", "Security", "Storage"].map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="os">Operating System</Label>
          <Input id="os" value={form.os} onChange={e => setForm(p => ({ ...p, os: e.target.value }))} required placeholder="e.g. Ubuntu 22.04" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="ipAddress">IP Address</Label>
          <Input id="ipAddress" value={form.ipAddress} onChange={e => setForm(p => ({ ...p, ipAddress: e.target.value }))} placeholder="e.g. 192.168.1.10" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="currentVersion">Current Version</Label>
          <Input id="currentVersion" value={form.currentVersion} onChange={e => setForm(p => ({ ...p, currentVersion: e.target.value }))} required placeholder="e.g. 22.04.2" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="latestVersion">Latest Version</Label>
          <Input id="latestVersion" value={form.latestVersion} onChange={e => setForm(p => ({ ...p, latestVersion: e.target.value }))} required placeholder="e.g. 22.04.3" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="lastPatchedAt">Last Patched Date</Label>
          <Input id="lastPatchedAt" type="date" value={form.lastPatchedAt} onChange={e => setForm(p => ({ ...p, lastPatchedAt: e.target.value }))} className="mt-1" />
        </div>
      </div>
      <div>
        <Label htmlFor="notes">Notes</Label>
        <Input id="notes" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Optional notes" className="mt-1" />
      </div>
      <div className="flex gap-3 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save System"}</Button>
      </div>
    </form>
  );
}

export function Systems() {
  const { data: systems, isLoading } = useListSystems();
  const createSystem = useCreateSystem();
  const updateSystem = useUpdateSystem();
  const deleteSystem = useDeleteSystem();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editSystem, setEditSystem] = useState<System | null>(null);

  const filtered = (systems ?? []).filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.os.toLowerCase().includes(search.toLowerCase()) ||
      (s.ipAddress ?? "").includes(search);
    const matchRisk = riskFilter === "all" || s.riskLevel === riskFilter;
    return matchSearch && matchRisk;
  });

  const handleCreate = async (data: CreateSystemBody | UpdateSystemBody) => {
    await createSystem.mutateAsync({ data: data as CreateSystemBody });
    queryClient.invalidateQueries({ queryKey: getListSystemsQueryKey() });
    toast({ title: "System added successfully" });
    setShowForm(false);
  };

  const handleUpdate = async (data: CreateSystemBody | UpdateSystemBody) => {
    if (!editSystem) return;
    await updateSystem.mutateAsync({ id: editSystem.id, data: data as UpdateSystemBody });
    queryClient.invalidateQueries({ queryKey: getListSystemsQueryKey() });
    toast({ title: "System updated successfully" });
    setEditSystem(null);
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    await deleteSystem.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListSystemsQueryKey() });
    toast({ title: "System deleted" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground tracking-tight">System Inventory</h2>
          <p className="text-muted-foreground text-sm mt-1">Track all systems and their patch status</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Add System
        </Button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, OS, or IP..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={riskFilter} onValueChange={setRiskFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Risk level" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-border">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading systems...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Server className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No systems found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">System</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">OS / IP</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Version</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Risk</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Patched</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sys, i) => (
                    <tr key={sys.id} className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${i % 2 === 0 ? "" : "bg-card/30"}`}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{sys.name}</div>
                        <div className="text-xs text-muted-foreground">{sys.category}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-foreground">{sys.os}</div>
                        <div className="text-xs text-muted-foreground font-mono">{sys.ipAddress ?? "—"}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs">
                          <span className="text-muted-foreground">Current: </span>
                          <span className="text-foreground">{sys.currentVersion}</span>
                        </div>
                        <div className="font-mono text-xs">
                          <span className="text-muted-foreground">Latest: </span>
                          <span className="text-green-400">{sys.latestVersion}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {sys.isOutdated ? (
                          <span className="flex items-center gap-1 text-amber-400 text-xs font-medium">
                            <AlertTriangle className="h-3 w-3" /> Outdated
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-green-400 text-xs font-medium">
                            <CheckCircle className="h-3 w-3" /> Up to date
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <RiskBadge level={sys.riskLevel} />
                          <span className="text-xs text-muted-foreground">{sys.riskScore}/100</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {sys.lastPatchedAt ? new Date(sys.lastPatchedAt).toLocaleDateString() : "Never"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" onClick={() => setEditSystem(sys)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(sys.id, sys.name)} className="text-red-400 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Add New System</DialogTitle></DialogHeader>
          <SystemForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} loading={createSystem.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editSystem} onOpenChange={() => setEditSystem(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Edit System — {editSystem?.name}</DialogTitle></DialogHeader>
          {editSystem && (
            <SystemForm initial={editSystem} onSubmit={handleUpdate} onCancel={() => setEditSystem(null)} loading={updateSystem.isPending} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
