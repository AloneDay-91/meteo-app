import { useEffect, useState } from "react";
import type { SensorKey } from "@/lib/metrics";

export type Route = { name: "home" } | { name: "sensor"; sensor: SensorKey };

const SENSOR_BY_ID: Record<string, SensorKey> = { "1": "sensor1", "2": "sensor2" };

export function parseRoute(hash: string): Route {
  const match = /^#\/capteur\/(\d+)\/?$/.exec(hash);
  const sensor = match ? SENSOR_BY_ID[match[1]] : undefined;
  return sensor ? { name: "sensor", sensor } : { name: "home" };
}

export function sensorHref(sensor: SensorKey): string {
  return `#/capteur/${sensor === "sensor1" ? 1 : 2}`;
}

/** Minimal hash router: static hosting (nginx) needs no rewrite rules. */
export function useRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return parseRoute(hash);
}
