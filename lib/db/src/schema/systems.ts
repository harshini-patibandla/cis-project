import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const systemsTable = pgTable("systems", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  ipAddress: text("ip_address"),
  os: text("os").notNull(),
  currentVersion: text("current_version").notNull(),
  latestVersion: text("latest_version").notNull(),
  lastPatchedAt: timestamp("last_patched_at", { withTimezone: true }),
  riskScore: integer("risk_score").notNull().default(0),
  riskLevel: text("risk_level").notNull().default("low"),
  isOutdated: boolean("is_outdated").notNull().default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSystemSchema = createInsertSchema(systemsTable).omit({ id: true, riskScore: true, riskLevel: true, isOutdated: true, createdAt: true, updatedAt: true });
export type InsertSystem = z.infer<typeof insertSystemSchema>;
export type SystemRecord = typeof systemsTable.$inferSelect;
