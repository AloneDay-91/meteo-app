import { describe, expect, it } from "vitest";
import { downsample, filterByRange, summarize, valueHoursAgo } from "./series";
import { parseRoute, sensorHref } from "./route";
import { availableMetrics } from "./metrics";

const at = (hour: number, value: number) => ({
  timestamp: `2026-08-05 ${String(hour).padStart(2, "0")}:00:00`,
  value,
});
const points = [at(0, 10), at(6, 20), at(12, 30), at(18, 40)];

describe("filterByRange", () => {
  it("keeps points within the window of the latest point", () => {
    expect(filterByRange(points, 0.5).map((p) => p.value)).toEqual([20, 30, 40]);
    expect(filterByRange(points, 1)).toHaveLength(4);
    expect(filterByRange([], 1)).toEqual([]);
  });
});

describe("downsample", () => {
  it("returns the input when under the limit", () => {
    expect(downsample(points, 10)).toBe(points);
  });
  it("averages buckets and keeps the last timestamp", () => {
    const result = downsample(points, 2);
    expect(result.map((p) => p.value)).toEqual([15, 35]);
    expect(result[0].timestamp).toBe(points[1].timestamp);
  });
});

describe("summarize", () => {
  it("computes min, max, average, first and last", () => {
    expect(summarize([3, 1, 2])).toEqual({ count: 3, min: 1, max: 3, avg: 2, first: 3, last: 2 });
    expect(summarize([])).toBeNull();
  });
});

describe("valueHoursAgo", () => {
  it("finds the last point at least N hours before the latest", () => {
    expect(valueHoursAgo(points, (p) => p.value, 7)).toBe(20);
    expect(valueHoursAgo(points, (p) => p.value, 24)).toBeNull();
  });
});

describe("route", () => {
  it("parses sensor pages and falls back to home", () => {
    expect(parseRoute("#/capteur/2")).toEqual({ name: "sensor", sensor: "sensor2" });
    expect(parseRoute("#/capteur/9")).toEqual({ name: "home" });
    expect(parseRoute("")).toEqual({ name: "home" });
    expect(sensorHref("sensor1")).toBe("#/capteur/1");
  });
});

describe("availableMetrics", () => {
  const base = { temperature: 20, humidity: 40, pressure: 1010, gas_resistance: 50 };
  it("hides the IAQ index when the server does not send it", () => {
    expect(availableMetrics([{ sensor1: base }])).toEqual(["temperature", "humidity", "pressure", "gas_resistance"]);
  });
  it("keeps every metric when the server sends the IAQ index", () => {
    expect(availableMetrics([{ sensor1: { ...base, iaq: 20 } }])).toHaveLength(5);
  });
  it("keeps every metric while there is no data yet", () => {
    expect(availableMetrics([])).toHaveLength(5);
  });
});
