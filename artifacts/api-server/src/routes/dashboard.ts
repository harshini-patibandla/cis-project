import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, systemsTable, patchesTable, alertsTable } from "@workspace/db";
import { predictedRisk } from "../lib/riskEngine";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const systems = await db.select().from(systemsTable);
  const patches = await db.select().from(patchesTable);
  const alerts = await db.select().from(alertsTable);

  const totalSystems = systems.length;
  const outdatedSystems = systems.filter(s => s.isOutdated).length;
  const criticalAlerts = alerts.filter(a => a.severity === "critical" && !a.resolved).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const patchesAppliedToday = patches.filter(p => p.appliedAt && p.appliedAt >= today).length;

  const avgRisk = systems.length > 0
    ? systems.reduce((sum, s) => sum + s.riskScore, 0) / systems.length
    : 0;

  const upToDate = systems.filter(s => !s.isOutdated).length;
  const complianceRate = totalSystems > 0 ? (upToDate / totalSystems) * 100 : 100;

  const highRiskCount = systems.filter(s => s.riskLevel === "critical" || s.riskLevel === "high").length;
  const pendingPatches = patches.filter(p => p.status === "pending").length;

  res.json({
    totalSystems,
    outdatedSystems,
    criticalAlerts,
    patchesAppliedToday,
    averageRiskScore: Math.round(avgRisk * 10) / 10,
    complianceRate: Math.round(complianceRate * 10) / 10,
    highRiskCount,
    pendingPatches,
  });
});

router.get("/dashboard/risk-distribution", async (_req, res): Promise<void> => {
  const systems = await db.select().from(systemsTable);

  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const s of systems) {
    const level = s.riskLevel as keyof typeof counts;
    if (level in counts) counts[level]++;
  }

  res.json([
    { level: "Critical", count: counts.critical, color: "#ef4444" },
    { level: "High", count: counts.high, color: "#f97316" },
    { level: "Medium", count: counts.medium, color: "#eab308" },
    { level: "Low", count: counts.low, color: "#22c55e" },
  ]);
});

router.get("/dashboard/high-risk-systems", async (_req, res): Promise<void> => {
  const systems = await db.select().from(systemsTable);
  const patches = await db.select().from(patchesTable);

  const highRisk = systems
    .filter(s => s.riskScore >= 50)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 10)
    .map(s => {
      const pendingCount = patches.filter(p => p.systemId === s.id && p.status === "pending").length;
      let daysSince: number | null = null;
      if (s.lastPatchedAt) {
        daysSince = Math.floor((new Date().getTime() - s.lastPatchedAt.getTime()) / (1000 * 60 * 60 * 24));
      }
      return {
        id: s.id,
        name: s.name,
        riskScore: s.riskScore,
        riskLevel: s.riskLevel,
        pendingPatches: pendingCount,
        daysSinceLastPatch: daysSince,
        predictedRisk: predictedRisk(s.riskScore, pendingCount, daysSince),
      };
    });

  res.json(highRisk);
});

router.get("/dashboard/patch-compliance", async (_req, res): Promise<void> => {
  const patches = await db.select().from(patchesTable);

  const days: { date: string; applied: number; pending: number; failed: number }[] = [];
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);

    const dateStr = d.toISOString().split("T")[0];

    const applied = patches.filter(p => p.appliedAt && p.appliedAt >= d && p.appliedAt < next && p.status === "applied").length;
    const pending = patches.filter(p => p.createdAt >= d && p.createdAt < next && p.status === "pending").length;
    const failed = patches.filter(p => p.updatedAt >= d && p.updatedAt < next && p.status === "failed").length;

    days.push({ date: dateStr, applied, pending, failed });
  }

  res.json(days);
});

export default router;
