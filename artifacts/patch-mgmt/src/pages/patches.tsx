import { useState } from "react";
import { useListPatches, useCreatePatch, useUpdatePatch, useDeletePatch, useListSystems, getListPatchesQueryKey } from "@workspace/api-client-react";
import type { Patch, CreatePatchBody, UpdatePatchBody } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, ShieldAlert, Clock, CheckCircle, XCircle } from "lucide-react";

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    critical: "bg-red-500/20 text-red-400 border-red-500/30",
    high: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    low: "bg-green-500/20 text-green-400 border-green-500/30",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${colors[severity] || colors.low}`}>
      {severity.toUpperCase()}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { color: string; icon: React.ElementType }> = {
    applied: { color: "bg-green-500/20 text-green-400 border-green-500/30", icon: CheckCircle },
    pending: { color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30", icon: Clock },
    failed: { color: "bg-red-500/20 text-red-400 border-red-500/30", icon: XCircle },
  };
  const { color, icon: Icon } = config[status] || config.pending;
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold border flex items-center gap-1 w-fit ${color}`}>
      <Icon className="h-3 w-3" /> {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function PatchForm({ initial, systems, onSubmit, onCancel, loading }: {
  initial?: Partial<Patch>;
  systems: Array<{ id: number; name: string }>;
  onSubmit: (data: CreatePatchBody | UpdatePatchBody) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [form, setForm] = useState({
    systemId: initial?.systemId?.toString() ?? "",
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    patchVersion: initial?.patchVersion ?? "",
    severity: initial?.severity ?? "medium",
    status: initial?.status ?? "pending",
    releaseDate: initial?.releaseDate ? initial.releaseDate.split("T")[0] : "",
    appliedAt: initial?.appliedAt ? initial.appliedAt.split("T")[0] : "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      systemId: Number(form.systemId),
      title: form.title,
      description: form.description || null,
      patchVersion: form.patchVersion,
      severity: form.severity,
      status: form.status,
      releaseDate: form.releaseDate ? new Date(form.releaseDate).toISOString() : null,
      appliedAt: form.appliedAt ? new Date(form.appliedAt).toISOString() : null,
    } as CreatePatchBody);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>System</Label>
          <Select value={form.systemId} onValueChange={v => setForm(p => ({ ...p, systemId: v }))} required>
            <SelectTrigger className="mt-1"><SelectValue placeholder="Select system" /></SelectTrigger>
            <SelectContent>
              {systems.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="title">Patch Title</Label>
          <Input id="title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="e.g. OpenSSL Security Update" className="mt-1" />
        </div>
        <div>
          <Label htmlFor="patchVersion">Patch Version</Label>
          <Input id="patchVersion" value={form.patchVersion} onChange={e => setForm(p => ({ ...p, patchVersion: e.target.value }))} required placeholder="e.g. 3.1.5" className="mt-1" />
        </div>
        <div>
          <Label>Severity</Label>
          <Select value={form.severity} onValueChange={v => setForm(p => ({ ...p, severity: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["critical", "high", "medium", "low"].map(s => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
            <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["pending", "applied", "failed"].map(s => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="releaseDate">Release Date</Label>
          <Input id="releaseDate" type="date" value={form.releaseDate} onChange={e => setForm(p => ({ ...p, releaseDate: e.target.value }))} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="appliedAt">Applied Date</Label>
          <Input id="appliedAt" type="date" value={form.appliedAt} onChange={e => setForm(p => ({ ...p, appliedAt: e.target.value }))} className="mt-1" />
        </div>
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Input id="description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="CVE details or patch description" className="mt-1" />
      </div>
      <div className="flex gap-3 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Patch"}</Button>
      </div>
    </form>
  );
}

export function Patches() {
  const { data: patches, isLoading } = useListPatches();
  const { data: systems } = useListSystems();
  const createPatch = useCreatePatch();
  const updatePatch = useUpdatePatch();
  const deletePatch = useDeletePatch();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editPatch, setEditPatch] = useState<Patch | null>(null);

  const filtered = (patches ?? []).filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.systemName ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    const matchSeverity = severityFilter === "all" || p.severity === severityFilter;
    return matchSearch && matchStatus && matchSeverity;
  });

  const systemsList = (systems ?? []).map(s => ({ id: s.id, name: s.name }));

  const handleCreate = async (data: CreatePatchBody | UpdatePatchBody) => {
    await createPatch.mutateAsync({ data: data as CreatePatchBody });
    queryClient.invalidateQueries({ queryKey: getListPatchesQueryKey() });
    toast({ title: "Patch added successfully" });
    setShowForm(false);
  };

  const handleUpdate = async (data: CreatePatchBody | UpdatePatchBody) => {
    if (!editPatch) return;
    await updatePatch.mutateAsync({ id: editPatch.id, data: data as UpdatePatchBody });
    queryClient.invalidateQueries({ queryKey: getListPatchesQueryKey() });
    toast({ title: "Patch updated" });
    setEditPatch(null);
  };

  const handleMarkApplied = async (patch: Patch) => {
    await updatePatch.mutateAsync({ id: patch.id, data: { status: "applied", appliedAt: new Date().toISOString() } });
    queryClient.invalidateQueries({ queryKey: getListPatchesQueryKey() });
    toast({ title: `Patch marked as applied` });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this patch record?")) return;
    await deletePatch.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListPatchesQueryKey() });
    toast({ title: "Patch deleted" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground tracking-tight">Patch Tracker</h2>
          <p className="text-muted-foreground text-sm mt-1">Manage all system patches and their status</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Add Patch
        </Button>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search patches or systems..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="applied">Applied</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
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
            <div className="p-8 text-center text-muted-foreground text-sm">Loading patches...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <ShieldAlert className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No patches found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Patch</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">System</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Severity</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Days Delayed</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Release Date</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((patch, i) => (
                    <tr key={patch.id} className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${i % 2 === 0 ? "" : "bg-card/30"}`}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground">{patch.title}</div>
                        <div className="text-xs font-mono text-muted-foreground">v{patch.patchVersion}</div>
                      </td>
                      <td className="px-4 py-3 text-foreground">{patch.systemName ?? "—"}</td>
                      <td className="px-4 py-3"><SeverityBadge severity={patch.severity} /></td>
                      <td className="px-4 py-3"><StatusBadge status={patch.status} /></td>
                      <td className="px-4 py-3">
                        <span className={`font-mono text-sm font-semibold ${patch.daysDelayed > 30 ? "text-red-400" : patch.daysDelayed > 14 ? "text-amber-400" : "text-foreground"}`}>
                          {patch.daysDelayed}d
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {patch.releaseDate ? new Date(patch.releaseDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {patch.status === "pending" && (
                            <Button variant="ghost" size="sm" onClick={() => handleMarkApplied(patch)} className="text-green-400 hover:text-green-300 text-xs">
                              <CheckCircle className="h-3.5 w-3.5 mr-1" /> Apply
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => setEditPatch(patch)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(patch.id)} className="text-red-400 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></Button>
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
          <DialogHeader><DialogTitle>Add New Patch</DialogTitle></DialogHeader>
          <PatchForm systems={systemsList} onSubmit={handleCreate} onCancel={() => setShowForm(false)} loading={createPatch.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editPatch} onOpenChange={() => setEditPatch(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Edit Patch</DialogTitle></DialogHeader>
          {editPatch && (
            <PatchForm initial={editPatch} systems={systemsList} onSubmit={handleUpdate} onCancel={() => setEditPatch(null)} loading={updatePatch.isPending} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
