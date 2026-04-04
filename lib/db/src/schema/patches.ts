import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const patchesTable = pgTable("patches", {
  id: serial("id").primaryKey(),
  systemId: integer("system_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  patchVersion: text("patch_version").notNull(),
  severity: text("severity").notNull().default("medium"),
  status: text("status").notNull().default("pending"),
  releaseDate: timestamp("release_date", { withTimezone: true }),
  appliedAt: timestamp("applied_at", { withTimezone: true }),
  daysDelayed: integer("days_delayed").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPatchSchema = createInsertSchema(patchesTable).omit({ id: true, daysDelayed: true, createdAt: true, updatedAt: true });
export type InsertPatch = z.infer<typeof insertPatchSchema>;
export type PatchRecord = typeof patchesTable.$inferSelect;
