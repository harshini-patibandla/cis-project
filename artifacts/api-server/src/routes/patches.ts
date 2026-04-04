import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, patchesTable, systemsTable } from "@workspace/db";
import {
  CreatePatchBody,
  UpdatePatchBody,
  GetPatchParams,
  UpdatePatchParams,
  DeletePatchParams,
  ListPatchesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function computeDaysDelayed(releaseDate: Date | null, appliedAt: Date | null, status: string): number {
  if (!releaseDate) return 0;
  const endDate = appliedAt ?? new Date();
  const days = Math.floor((endDate.getTime() - releaseDate.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, days);
}

router.get("/patches", async (req, res): Promise<void> => {
  const queryParams = ListPatchesQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const allPatches = await db.select({
    patch: patchesTable,
    systemName: systemsTable.name,
  }).from(patchesTable)
    .leftJoin(systemsTable, eq(patchesTable.systemId, systemsTable.id));

  let filtered = allPatches;
  if (queryParams.data.systemId != null) {
    filtered = filtered.filter(r => r.patch.systemId === queryParams.data.systemId);
  }
  if (queryParams.data.status != null) {
    filtered = filtered.filter(r => r.patch.status === queryParams.data.status);
  }

  res.json(filtered.map(r => ({
    ...r.patch,
    systemName: r.systemName ?? null,
    description: r.patch.description ?? null,
    releaseDate: r.patch.releaseDate ? r.patch.releaseDate.toISOString() : null,
    appliedAt: r.patch.appliedAt ? r.patch.appliedAt.toISOString() : null,
    createdAt: r.patch.createdAt.toISOString(),
    updatedAt: r.patch.updatedAt.toISOString(),
  })));
});

router.post("/patches", async (req, res): Promise<void> => {
  const parsed = CreatePatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const releaseDate = parsed.data.releaseDate ? new Date(parsed.data.releaseDate) : null;
  const appliedAt = parsed.data.appliedAt ? new Date(parsed.data.appliedAt) : null;
  const daysDelayed = computeDaysDelayed(releaseDate, appliedAt, parsed.data.status);

  const [patch] = await db.insert(patchesTable).values({
    systemId: parsed.data.systemId,
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    patchVersion: parsed.data.patchVersion,
    severity: parsed.data.severity,
    status: parsed.data.status,
    releaseDate,
    appliedAt,
    daysDelayed,
  }).returning();

  const [system] = await db.select().from(systemsTable).where(eq(systemsTable.id, patch.systemId));

  res.status(201).json({
    ...patch,
    systemName: system?.name ?? null,
    description: patch.description ?? null,
    releaseDate: patch.releaseDate ? patch.releaseDate.toISOString() : null,
    appliedAt: patch.appliedAt ? patch.appliedAt.toISOString() : null,
    createdAt: patch.createdAt.toISOString(),
    updatedAt: patch.updatedAt.toISOString(),
  });
});

router.get("/patches/:id", async (req, res): Promise<void> => {
  const params = GetPatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [result] = await db.select({
    patch: patchesTable,
    systemName: systemsTable.name,
  }).from(patchesTable)
    .leftJoin(systemsTable, eq(patchesTable.systemId, systemsTable.id))
    .where(eq(patchesTable.id, params.data.id));

  if (!result) {
    res.status(404).json({ error: "Patch not found" });
    return;
  }

  res.json({
    ...result.patch,
    systemName: result.systemName ?? null,
    description: result.patch.description ?? null,
    releaseDate: result.patch.releaseDate ? result.patch.releaseDate.toISOString() : null,
    appliedAt: result.patch.appliedAt ? result.patch.appliedAt.toISOString() : null,
    createdAt: result.patch.createdAt.toISOString(),
    updatedAt: result.patch.updatedAt.toISOString(),
  });
});

router.patch("/patches/:id", async (req, res): Promise<void> => {
  const params = UpdatePatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(patchesTable).where(eq(patchesTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Patch not found" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.title != null) updates.title = parsed.data.title;
  if (parsed.data.description != null) updates.description = parsed.data.description;
  if (parsed.data.patchVersion != null) updates.patchVersion = parsed.data.patchVersion;
  if (parsed.data.severity != null) updates.severity = parsed.data.severity;
  if (parsed.data.status != null) updates.status = parsed.data.status;

  const newReleaseDate = parsed.data.releaseDate != null ? new Date(parsed.data.releaseDate) : existing.releaseDate;
  const newAppliedAt = parsed.data.appliedAt != null ? new Date(parsed.data.appliedAt) : existing.appliedAt;
  const newStatus = (parsed.data.status ?? existing.status);
  updates.releaseDate = newReleaseDate;
  updates.appliedAt = newAppliedAt;
  updates.daysDelayed = computeDaysDelayed(newReleaseDate, newAppliedAt, newStatus);

  const [patch] = await db.update(patchesTable).set(updates).where(eq(patchesTable.id, params.data.id)).returning();
  const [system] = await db.select().from(systemsTable).where(eq(systemsTable.id, patch.systemId));

  res.json({
    ...patch,
    systemName: system?.name ?? null,
    description: patch.description ?? null,
    releaseDate: patch.releaseDate ? patch.releaseDate.toISOString() : null,
    appliedAt: patch.appliedAt ? patch.appliedAt.toISOString() : null,
    createdAt: patch.createdAt.toISOString(),
    updatedAt: patch.updatedAt.toISOString(),
  });
});

router.delete("/patches/:id", async (req, res): Promise<void> => {
  const params = DeletePatchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patch] = await db.delete(patchesTable).where(eq(patchesTable.id, params.data.id)).returning();
  if (!patch) {
    res.status(404).json({ error: "Patch not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
