import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
} from "recharts";
import {
  Chart,
  ChartGrid,
  ChartLegend,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
  type ChartConfig,
} from "@/components/ui/Chart";
import { parseUtcTimestamp } from "@/lib/format";
import {
  IAQ_THRESHOLDS,
  METRICS,
  SENSORS,
  formatMetric,
  toneColor,
  type ChartVariant,
  type MetricKey,
  type SensorKey,
  type Zone,
} from "@/lib/metrics";

export type MetricPoint = { timestamp: string } & Partial<Record<SensorKey, number>>;

function formatTick(timestamp: string, withTime: boolean) {
  return parseUtcTimestamp(timestamp).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Europe/Paris",
  });
}

function zoneRange(zone: Zone, unit: string): string {
  if (zone.from === undefined) return `< ${zone.to} ${unit}`;
  if (zone.to === undefined) return `> ${zone.from} ${unit}`;
  return `${zone.from} – ${zone.to} ${unit}`;
}

/** Explains the background bands: which temperatures count as cold, normal or hot. */
function ZoneLegend({ metric }: { metric: MetricKey }) {
  const { zones = [], unit } = METRICS[metric];
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {zones.map((zone) => (
        <li key={zone.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-xs"
            style={{ background: toneColor(zone.tone), opacity: 0.55 }}
          />
          <span className="font-medium text-foreground">{zone.label}</span>
          {zoneRange(zone, unit)}
        </li>
      ))}
    </ul>
  );
}

export function MetricChart({
  metric,
  data,
  sensors,
  variant,
  days,
  className = "aspect-auto h-65 w-full",
}: {
  metric: MetricKey;
  data: MetricPoint[];
  sensors: SensorKey[];
  /** Defaults to the metric's own chart type. */
  variant?: ChartVariant;
  /** Length of the displayed period, used to pick the X axis precision. */
  days: number;
  className?: string;
}) {
  const config = METRICS[metric];
  const kind = variant ?? config.variant;
  const uid = React.useId().replace(/:/g, "");
  const withTime = days <= 7;

  const chartConfig = Object.fromEntries(
    sensors.map((s) => [s, { label: SENSORS[s].name, color: config.colors[s] }])
  ) satisfies ChartConfig;

  // Readings are never negative, so the padded axis stops at zero.
  const domain: [number | ((min: number) => number), number | "auto" | ((max: number) => number)] =
    kind === "bar"
      ? [0, "auto"]
      : [(min) => Math.max(0, min - config.yPadding), (max) => max + config.yPadding];

  const common = { data, margin: { top: 8, right: 8, left: 0, bottom: 0 } };
  const axes = [
    <ChartGrid key="grid" />,
    <ChartYAxis
      key="y"
      domain={domain}
      tickFormatter={(value: number) => formatMetric(value, config)}
      width={54}
    />,
    <ChartXAxis
      key="x"
      dataKey="timestamp"
      minTickGap={48}
      tickFormatter={(value: string) => formatTick(value, withTime)}
    />,
    <ChartTooltip
      key="tooltip"
      cursor={kind === "bar" ? undefined : { stroke: "var(--border)" }}
      labelFormatter={(value) => formatTick(String(value), true)}
    />,
  ];
  const legend = sensors.length > 1 ? <ChartLegend key="legend" /> : null;
  // Background bands (e.g. cold / normal / hot), clipped to the visible range.
  const zoneBands = (config.zones ?? []).flatMap((zone) => {
    const bands = [
      <ReferenceArea
        key={`zone-${zone.label}`}
        y1={zone.from ?? -1000}
        y2={zone.to ?? 1000}
        ifOverflow="hidden"
        fill={toneColor(zone.tone)}
        fillOpacity={0.09}
        stroke="none"
      />,
    ];
    if (zone.to !== undefined) {
      bands.push(
        <ReferenceLine
          key={`zone-line-${zone.label}`}
          y={zone.to}
          stroke={toneColor(zone.tone)}
          strokeDasharray="4 4"
          strokeOpacity={0.5}
        />
      );
    }
    return bands;
  });
  const thresholds =
    metric === "gas_resistance"
      ? IAQ_THRESHOLDS.map((t) => (
          <ReferenceLine
            key={t.from}
            y={t.from}
            stroke={`var(--${t.tone}-solid)`}
            strokeDasharray="4 4"
            strokeOpacity={0.6}
          />
        ))
      : null;

  let chart: React.ReactElement<{ width?: number; height?: number; responsive?: boolean }>;
  if (kind === "bar") {
    chart = (
      <BarChart {...common} barGap={2}>
        {axes}
        {sensors.map((s) => (
          <Bar key={s} isAnimationActive={false} dataKey={s} fill={`var(--color-${s})`} radius={[3, 3, 0, 0]} maxBarSize={14} />
        ))}
        {legend}
      </BarChart>
    );
  } else if (kind === "line") {
    chart = (
      <LineChart {...common}>
        {axes}
        {zoneBands}
        {sensors.map((s) => (
          <Line
            key={s}
            isAnimationActive={false}
            dataKey={s}
            type="monotone"
            stroke={`var(--color-${s})`}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
        {legend}
      </LineChart>
    );
  } else {
    chart = (
      <AreaChart {...common}>
        <defs>
          {sensors.map((s) => (
            <linearGradient key={s} id={`${uid}-${s}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={`var(--color-${s})`} stopOpacity={config.zones ? 0.14 : 0.45} />
              <stop offset="95%" stopColor={`var(--color-${s})`} stopOpacity={config.zones ? 0.01 : 0.03} />
            </linearGradient>
          ))}
        </defs>
        {axes}
        {zoneBands}
        {thresholds}
        {sensors.map((s) => (
          <Area
            key={s}
            isAnimationActive={false}
            dataKey={s}
            type="monotone"
            stroke={`var(--color-${s})`}
            strokeWidth={1.75}
            fill={`url(#${uid}-${s})`}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
        {legend}
      </AreaChart>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Chart config={chartConfig} className={className}>
        {chart}
      </Chart>
      {config.zones ? <ZoneLegend metric={metric} /> : null}
    </div>
  );
}
