import { parseUtcTimestamp } from "@/lib/format";

export const RANGES = [
  { value: "24h", label: "24 h", days: 1 },
  { value: "7d", label: "7 j", days: 7 },
  { value: "30d", label: "30 j", days: 30 },
  { value: "90d", label: "3 mois", days: 90 },
] as const;
export type RangeKey = (typeof RANGES)[number]["value"];

export function rangeDays(range: RangeKey): number {
  return RANGES.find((r) => r.value === range)?.days ?? 7;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Keeps the points within `days` of the most recent one (not of the wall clock). */
export function filterByRange<T extends { timestamp: string }>(points: T[], days: number): T[] {
  if (points.length === 0) return points;
  const latest = parseUtcTimestamp(points[points.length - 1].timestamp).getTime();
  return points.filter((p) => latest - parseUtcTimestamp(p.timestamp).getTime() <= days * DAY_MS);
}

/**
 * Averages consecutive points into buckets so a chart never draws more than
 * about `maxPoints`. Numeric fields are averaged; the bucket keeps its last timestamp.
 */
export function downsample<T extends { timestamp: string }>(points: T[], maxPoints: number): T[] {
  if (points.length <= maxPoints) return points;
  const size = Math.ceil(points.length / maxPoints);
  const result: T[] = [];
  for (let i = 0; i < points.length; i += size) {
    const bucket = points.slice(i, i + size);
    const merged: Record<string, unknown> = { ...bucket[bucket.length - 1] };
    for (const key of Object.keys(merged)) {
      if (typeof merged[key] !== "number") continue;
      const sum = bucket.reduce((acc, p) => acc + ((p as Record<string, unknown>)[key] as number), 0);
      merged[key] = Math.round((sum / bucket.length) * 100) / 100;
    }
    result.push(merged as T);
  }
  return result;
}

export interface Summary {
  count: number;
  min: number;
  max: number;
  avg: number;
  first: number;
  last: number;
}

export function summarize(values: number[]): Summary | null {
  if (values.length === 0) return null;
  let min = values[0];
  let max = values[0];
  let sum = 0;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
  }
  return {
    count: values.length,
    min,
    max,
    avg: sum / values.length,
    first: values[0],
    last: values[values.length - 1],
  };
}

/** Value of the last point at least `hours` before the most recent one, or null. */
export function valueHoursAgo<T extends { timestamp: string }>(
  points: T[],
  pick: (point: T) => number,
  hours: number
): number | null {
  if (points.length === 0) return null;
  const target = parseUtcTimestamp(points[points.length - 1].timestamp).getTime() - hours * 3_600_000;
  for (let i = points.length - 1; i >= 0; i--) {
    if (parseUtcTimestamp(points[i].timestamp).getTime() <= target) return pick(points[i]);
  }
  return null;
}
