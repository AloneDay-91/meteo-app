import { Droplets, Gauge, Thermometer, Waves, Wind, type LucideIcon } from "lucide-react";
import type { MeasurementMetrics } from "@/types";

export type MetricKey = keyof MeasurementMetrics;
export type SensorKey = "sensor1" | "sensor2";
export type ChartVariant = "area" | "line" | "bar";
export type Tone = "gray" | "orange" | "cyan" | "indigo" | "jade" | "crimson";

export interface Zone {
  label: string;
  /** Inclusive lower bound; omitted for the open-ended lowest zone. */
  from?: number;
  /** Exclusive upper bound; omitted for the open-ended highest zone. */
  to?: number;
  tone: Tone;
}

export interface MetricConfig {
  key: MetricKey;
  label: string;
  unit: string;
  icon: LucideIcon;
  /** Digits kept when a value is displayed. */
  decimals: number;
  /** Padding added around the data on the Y axis. */
  yPadding: number;
  /** Colour of the metric's tabs. */
  tone: Tone;
  /** One hue per sensor, taken from the Planar palette. */
  colors: Record<SensorKey, string>;
  /** Chart type used on the sensor page, so each metric reads differently. */
  variant: ChartVariant;
  /** Which direction is the good one (up for gas resistance, down for the IAQ index). */
  better?: "up" | "down";
  /** Value ranges drawn as background bands, with neutral series colours. */
  zones?: Zone[];
}

/** CSS colour of a tone; "gray" has no solid token, so it maps to the neutral text colour. */
export const toneColor = (tone: Tone) =>
  tone === "gray" ? "var(--muted-foreground)" : `var(--${tone}-solid)`;
const solid = toneColor;

/** Bosch IAQ bands, grouped in the four levels the server labels. */
export const IAQ_ZONES: Zone[] = [
  { label: "Excellente", to: 50, tone: "jade" },
  { label: "Bonne", from: 50, to: 100, tone: "cyan" },
  { label: "Moyenne", from: 100, to: 150, tone: "orange" },
  { label: "Mauvaise", from: 150, tone: "crimson" },
];

// Indigo for the first sensor, an indigo-to-crimson blend (violet pink) for the second.
const CALM_COLORS = {
  sensor1: "var(--indigo-solid)",
  sensor2: "color-mix(in oklch, var(--indigo-solid) 40%, var(--crimson-solid))",
};

/** Comfort thresholds for an indoor temperature, in °C. */
export const TEMPERATURE_ZONES: Zone[] = [
  { label: "Froid", to: 18, tone: "cyan" },
  { label: "Normal", from: 18, to: 24, tone: "jade" },
  { label: "Chaud", from: 24, tone: "orange" },
];

export const METRICS: Record<MetricKey, MetricConfig> = {
  temperature: {
    key: "temperature",
    label: "Température",
    unit: "°C",
    icon: Thermometer,
    decimals: 1,
    yPadding: 1,
    tone: "indigo",
    // Calm lines that read in light and dark: the colour is carried by the cold / normal / hot bands.
    colors: CALM_COLORS,
    variant: "area",
    zones: TEMPERATURE_ZONES,
  },
  humidity: {
    key: "humidity",
    label: "Humidité",
    unit: "%",
    icon: Droplets,
    decimals: 1,
    yPadding: 2,
    tone: "cyan",
    colors: { sensor1: solid("cyan"), sensor2: solid("indigo") },
    variant: "bar",
  },
  pressure: {
    key: "pressure",
    label: "Pression",
    unit: "hPa",
    icon: Gauge,
    decimals: 1,
    yPadding: 1,
    tone: "orange",
    colors: { sensor1: solid("orange"), sensor2: solid("crimson") },
    variant: "line",
  },
  iaq: {
    key: "iaq",
    label: "Qualité de l'air",
    unit: "IAQ",
    icon: Wind,
    decimals: 0,
    yPadding: 10,
    tone: "jade",
    colors: CALM_COLORS,
    variant: "area",
    better: "down",
    zones: IAQ_ZONES,
  },
  gas_resistance: {
    key: "gas_resistance",
    label: "Résistance du gaz",
    unit: "kΩ",
    icon: Waves,
    decimals: 1,
    yPadding: 5,
    tone: "gray",
    colors: { sensor1: solid("jade"), sensor2: solid("orange") },
    variant: "line",
    better: "up",
  },
};

export const METRIC_KEYS = Object.keys(METRICS) as MetricKey[];

export const SENSORS: Record<SensorKey, { id: string; name: string }> = {
  sensor1: { id: "1", name: "Capteur Principal" },
  sensor2: { id: "2", name: "Capteur Secondaire" },
};

export function formatMetric(value: number, metric: MetricConfig): string {
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: metric.decimals,
  });
}

/**
 * Metrics the server actually returns. An older server has no `iaq` field, so
 * the interface hides what is missing instead of failing on it.
 */
export function availableMetrics(
  measurements: { sensor1: Partial<Record<MetricKey, number>> }[]
): MetricKey[] {
  const latest = measurements[measurements.length - 1];
  if (!latest) return METRIC_KEYS;
  return METRIC_KEYS.filter((key) => typeof latest.sensor1[key] === "number");
}
