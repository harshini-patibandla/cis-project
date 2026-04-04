import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, systemsTable } from "@workspace/db";
import {
  CreateSystemBody,
  UpdateSystemBody,
  GetSystemParams,
  UpdateSystemParams,
  DeleteSystemParams,
} from "@workspace/api-zod";
import { computeRiskScore, getRiskLevel } from "../lib/riskEngine";

const router: IRouter = Router();

router.get("/systems", async (req, res): Promise<void> => {
  const systems = await db.select().from(systemsTable).orderBy(systemsTable.name);
  res.json(systems.map(s => ({
    ...s,
    ipAddress: s.ipAddress ?? null,
    lastPatchedAt: s.lastPatchedAt ? s.lastPatchedAt.toISOString() : null,
    notes: s.notes ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  })));
});

router.post("/systems", async (req, res): Promise<void> => {
  const parsed = CreateSystemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, category, ipAddress, os, currentVersion, latestVersion, lastPatchedAt, notes } = parsed.data;
  const isOutdated = currentVersion !== latestVersion;
  const lastPatched = lastPatchedAt ? new Date(lastPatchedAt) : null;
  const riskScore = computeRiskScore(lastPatched, isOutdated);
  const riskLevel = getRiskLevel(riskScore);

  const [system] = await db.insert(systemsTable).values({
    name,
    category,
    ipAddress: ipAddress ?? null,
    os,
    currentVersion,
    latestVersion,
    lastPatchedAt: lastPatched,
    riskScore,
    riskLevel,
    isOutdated,
    notes: notes ?? null,
  }).returning();

  res.status(201).json({
    ...system,
    ipAddress: system.ipAddress ?? null,
    lastPatchedAt: system.lastPatchedAt ? system.lastPatchedAt.toISOString() : null,
    notes: system.notes ?? null,
    createdAt: system.createdAt.toISOString(),
    updatedAt: system.updatedAt.toISOString(),
  });
});

router.get("/systems/:id", async (req, res): Promise<void> => {
  const params = GetSystemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [system] = await db.select().from(systemsTable).where(eq(systemsTable.id, params.data.id));
  if (!system) {
    res.status(404).json({ error: "System not found" });
    return;
  }

  res.json({
    ...system,
    ipAddress: system.ipAddress ?? null,
    lastPatchedAt: system.lastPatchedAt ? system.lastPatchedAt.toISOString() : null,
    notes: system.notes ?? null,
    createdAt: system.createdAt.toISOString(),
    updatedAt: system.updatedAt.toISOString(),
  });
});

router.patch("/systems/:id", async (req, res): Promise<void> => {
  const params = UpdateSystemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateSystemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(systemsTable).where(eq(systemsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "System not found" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name != null) updates.name = parsed.data.name;
  if (parsed.data.category != null) updates.category = parsed.data.category;
  if (parsed.data.ipAddress != null) updates.ipAddress = parsed.data.ipAddress;
  if (parsed.data.os != null) updates.os = parsed.data.os;
  if (parsed.data.notes != null) updates.notes = parsed.data.notes;

  const newCurrentVersion = parsed.data.currentVersion ?? existing.currentVersion;
  const newLatestVersion = parsed.data.latestVersion ?? existing.latestVersion;
  updates.currentVersion = newCurrentVersion;
  updates.latestVersion = newLatestVersion;

  const newLastPatchedAt = parsed.data.lastPatchedAt != null
    ? new Date(parsed.data.lastPatchedAt)
    : existing.lastPatchedAt;
  updates.lastPatchedAt = newLastPatchedAt;

  const isOutdated = newCurrentVersion !== newLatestVersion;
  const riskScore = computeRiskScore(newLastPatchedAt, isOutdated);
  const riskLevel = getRiskLevel(riskScore);
  updates.isOutdated = isOutdated;
  updates.riskScore = riskScore;
  updates.riskLevel = riskLevel;

  const [system] = await db.update(systemsTable).set(updates).where(eq(systemsTable.id, params.data.id)).returning();

  res.json({
    ...system,
    ipAddress: system.ipAddress ?? null,
    lastPatchedAt: system.lastPatchedAt ? system.lastPatchedAt.toISOString() : null,
    notes: system.notes ?? null,
    createdAt: system.createdAt.toISOString(),
    updatedAt: system.updatedAt.toISOString(),
  });
});

router.delete("/systems/:id", async (req, res): Promise<void> => {
  const params = DeleteSystemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [system] = await db.delete(systemsTable).where(eq(systemsTable.id, params.data.id)).returning();
  if (!system) {
    res.status(404).json({ error: "System not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
