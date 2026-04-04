import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, alertsTable, systemsTable } from "@workspace/db";
import {
  ListAlertsQueryParams,
  ResolveAlertParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const queryParams = ListAlertsQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const allAlerts = await db.select({
    alert: alertsTable,
    systemName: systemsTable.name,
  }).from(alertsTable)
    .leftJoin(systemsTable, eq(alertsTable.systemId, systemsTable.id));

  let filtered = allAlerts;
  if (queryParams.data.severity != null) {
    filtered = filtered.filter(r => r.alert.severity === queryParams.data.severity);
  }
  if (queryParams.data.resolved != null) {
    const resolvedBool = queryParams.data.resolved === "true";
    filtered = filtered.filter(r => r.alert.resolved === resolvedBool);
  }

  res.json(filtered.map(r => ({
    ...r.alert,
    systemName: r.systemName ?? null,
    resolvedAt: r.alert.resolvedAt ? r.alert.resolvedAt.toISOString() : null,
    createdAt: r.alert.createdAt.toISOString(),
  })));
});

router.patch("/alerts/:id/resolve", async (req, res): Promise<void> => {
  const params = ResolveAlertParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db.select().from(alertsTable).where(eq(alertsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }

  const [alert] = await db.update(alertsTable).set({
    resolved: true,
    resolvedAt: new Date(),
  }).where(eq(alertsTable.id, params.data.id)).returning();

  const [system] = await db.select().from(systemsTable).where(eq(systemsTable.id, alert.systemId));

  res.json({
    ...alert,
    systemName: system?.name ?? null,
    resolvedAt: alert.resolvedAt ? alert.resolvedAt.toISOString() : null,
    createdAt: alert.createdAt.toISOString(),
  });
});

export default router;
