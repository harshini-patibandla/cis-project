export function computeRiskScore(lastPatchedAt: Date | null, isOutdated: boolean): number {
  if (!isOutdated) return 0;
  if (!lastPatchedAt) return 95;

  const now = new Date();
  const daysSince = Math.floor((now.getTime() - lastPatchedAt.getTime()) / (1000 * 60 * 60 * 24));

  let score = 0;
  if (daysSince <= 7) score = 20;
  else if (daysSince <= 14) score = 35;
  else if (daysSince <= 30) score = 55;
  else if (daysSince <= 60) score = 72;
  else if (daysSince <= 90) score = 85;
  else score = 95;

  return Math.min(score, 100);
}

export function getRiskLevel(score: number): string {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 30) return "medium";
  return "low";
}

export function predictedRisk(riskScore: number, pendingPatches: number, daysSinceLastPatch: number | null): string {
  const days = daysSinceLastPatch ?? 999;
  if (riskScore >= 80 || (pendingPatches >= 3 && days > 30)) return "Imminent breach risk — immediate action required";
  if (riskScore >= 60 || (pendingPatches >= 2 && days > 14)) return "Elevated vulnerability — patch within 48 hours";
  if (riskScore >= 30 || pendingPatches >= 1) return "Moderate exposure — schedule patch soon";
  return "Low risk — maintain current schedule";
}
