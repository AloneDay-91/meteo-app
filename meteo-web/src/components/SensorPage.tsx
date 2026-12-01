import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/Breadcrumb";
import { DataList, DataListItem, DataListLabel, DataListValue } from "@/components/ui/DataList";
import { Gauge, type GaugeColor } from "@/components/ui/Gauge";
import { Stat, StatDelta, StatDescription, StatLabel, StatValue } from "@/components/ui/Stat";
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@/components/ui/Tabs";
import { MeasuresTable, type SensorHistoryRow } from "@/components/MeasuresTable";
import { MetricChart } from "@/components/MetricChart";
import { RangeTabs } from "@/components/RangeTabs";
import { formatParisDate, formatParisTime } from "@/lib/format";
import {
  IAQ_THRESHOLDS,
  METRICS,
  METRIC_KEYS,
  SENSORS,
  formatMetric,
  type MetricKey,
  type SensorKey,
} from "@/lib/metrics";
import { downsample, filterByRange, rangeDays, summarize, valueHoursAgo, type RangeKey } from "@/lib/series";
import type { Measurements, SensorReading } from "@/types";

const MAX_POINTS = 240;
const MAX_BARS = 48;

const IAQ_TONE: Record<string, BadgeColor & GaugeColor> = {
  "#28a745": "jade",
  "#17a2b8": "cyan",
  "#ffc107": "orange",
  "#dc3545": "crimson",
};

function KeyFigure({
  metric,
  rows,
  current,
}: {
  metric: MetricKey;
  rows: SensorHistoryRow[];
  current: number | "--";
}) {
  const config = METRICS[metric];
  const Icon = config.icon;
  const dayAgo = valueHoursAgo(rows, (row) => row[metric], 24);
  const delta = typeof current === "number" && dayAgo !== null ? current - dayAgo : null;
  const trend = delta === null || Math.abs(delta) < 0.05 ? "neutral" : delta > 0 ? "up" : "down";
  const intent =
    trend === "neutral" || !config.higherIsBetter
      ? "neutral"
      : trend === "up"
        ? "positive"
        : "negative";

  return (
    <Stat className="gap-2 rounded-2xl bg-muted/60 p-4">
      <StatLabel className="flex items-center gap-1.5">
        <Icon className="size-3.5" strokeWidth={1.75} style={{ color: config.colors.sensor1 }} />
        {config.label}
      </StatLabel>
      <StatValue>
        {current === "--" ? "--" : formatMetric(current, config)}
        {current === "--" ? null : (
          <span className="ml-1 text-xs font-normal text-muted-foreground">{config.unit}</span>
        )}
      </StatValue>
      {delta !== null ? (
        <StatDelta trend={trend} intent={intent} srLabel="Variation sur 24 heures">
          {delta > 0 ? "+" : ""}
          {formatMetric(delta, config)} {config.unit}
        </StatDelta>
      ) : null}
      <StatDescription>{delta !== null ? "vs il y a 24 h" : "pas assez d'historique"}</StatDescription>
    </Stat>
  );
}

export function SensorPage({
  sensor,
  reading,
  measurements,
}: {
  sensor: SensorKey;
  reading: SensorReading;
  measurements: Measurements;
}) {
  const [range, setRange] = React.useState<RangeKey>("7d");
  const days = rangeDays(range);
  const other: SensorKey = sensor === "sensor1" ? "sensor2" : "sensor1";

  const rows = React.useMemo<SensorHistoryRow[]>(
    () => measurements.map((m) => ({ timestamp: m.timestamp, ...m[sensor] })),
    [measurements, sensor]
  );
  const periodRows = React.useMemo(() => filterByRange(rows, days), [rows, days]);
  const first = periodRows[0];
  const last = periodRows[periodRows.length - 1];
  const tone = IAQ_TONE[reading.iaq_color] ?? "gray";
  const gas = typeof reading.gas_resistance === "number" ? reading.gas_resistance : null;

  const seriesFor = (metric: MetricKey) => {
    const points = periodRows.map((row) => ({ timestamp: row.timestamp, [sensor]: row[metric] }));
    return downsample(points, METRICS[metric].variant === "bar" ? MAX_BARS : MAX_POINTS);
  };

  // Average gap between the two sensors over the period, per metric.
  const gaps = React.useMemo(() => {
    const inRange = filterByRange(measurements, days);
    return METRIC_KEYS.map((metric) => {
      const diffs = inRange.map((m) => m[sensor][metric] - m[other][metric]);
      return { metric, summary: summarize(diffs) };
    });
  }, [measurements, days, sensor, other]);

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#/">Accueil</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{reading.label}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-6">
          <div className="grid gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-medium tracking-tight">{reading.label}</h2>
              <Badge color={tone}>{reading.iaq_text}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Capteur environnemental BME680
              {last ? ` · dernière mesure le ${formatParisDate(last.timestamp)} à ${formatParisTime(last.timestamp)}` : ""}
            </p>
          </div>
          {gas !== null ? (
            <Gauge
              size={120}
              thickness={10}
              value={gas}
              min={0}
              max={150}
              thresholds={IAQ_THRESHOLDS.map((t) => ({ from: t.from, color: t.tone }))}
              color="crimson"
              format={(value) => Math.round(value)}
              label="kOhms"
              aria-label="Résistance du capteur de gaz"
            />
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {METRIC_KEYS.map((metric) => (
          <KeyFigure key={metric} metric={metric} rows={rows} current={reading[metric]} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {periodRows.length} mesures sur la période
          {first && last ? ` · du ${formatParisDate(first.timestamp)} au ${formatParisDate(last.timestamp)}` : ""}
        </p>
        <RangeTabs value={range} onValueChange={setRange} />
      </div>

      <Tabs defaultValue="charts">
        <TabsList variant="line" aria-label="Sections du capteur">
          <TabsIndicator />
          <TabsTab value="charts">Graphiques</TabsTab>
          <TabsTab value="stats">Statistiques</TabsTab>
          <TabsTab value="data">Mesures</TabsTab>
        </TabsList>

        <TabsPanel value="charts" keepMounted={false}>
          <div className="grid gap-6 pt-3 md:grid-cols-2">
            {METRIC_KEYS.map((metric) => {
              const config = METRICS[metric];
              return (
                <Card key={metric}>
                  <CardHeader className="grid gap-1.5">
                    <CardTitle className="flex items-center gap-2">
                      <config.icon className="size-4" strokeWidth={1.75} style={{ color: config.colors[sensor] }} />
                      {config.label}
                    </CardTitle>
                    <CardDescription>{config.unit}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <MetricChart
                      metric={metric}
                      data={seriesFor(metric)}
                      sensors={[sensor]}
                      days={days}
                      className="aspect-auto h-52 w-full"
                    />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsPanel>

        <TabsPanel value="stats" keepMounted={false}>
          <div className="grid gap-6 pt-3 md:grid-cols-2">
            {METRIC_KEYS.map((metric) => {
              const config = METRICS[metric];
              const summary = summarize(periodRows.map((row) => row[metric]));
              const unit = (value: number) => `${formatMetric(value, config)} ${config.unit}`;
              return (
                <Card key={metric}>
                  <CardHeader className="grid gap-1.5">
                    <CardTitle className="flex items-center gap-2">
                      <config.icon className="size-4" strokeWidth={1.75} style={{ color: config.colors[sensor] }} />
                      {config.label}
                    </CardTitle>
                    <CardDescription>Sur la période sélectionnée</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {summary ? (
                      <DataList size="sm">
                        <DataListItem>
                          <DataListLabel>Minimum</DataListLabel>
                          <DataListValue>{unit(summary.min)}</DataListValue>
                        </DataListItem>
                        <DataListItem>
                          <DataListLabel>Maximum</DataListLabel>
                          <DataListValue>{unit(summary.max)}</DataListValue>
                        </DataListItem>
                        <DataListItem>
                          <DataListLabel>Moyenne</DataListLabel>
                          <DataListValue>{unit(summary.avg)}</DataListValue>
                        </DataListItem>
                        <DataListItem>
                          <DataListLabel>Amplitude</DataListLabel>
                          <DataListValue>{unit(summary.max - summary.min)}</DataListValue>
                        </DataListItem>
                        <DataListItem>
                          <DataListLabel>Évolution</DataListLabel>
                          <DataListValue>
                            {summary.last - summary.first > 0 ? "+" : ""}
                            {unit(summary.last - summary.first)}
                          </DataListValue>
                        </DataListItem>
                      </DataList>
                    ) : (
                      <p className="text-xs text-muted-foreground">Aucune mesure sur cette période.</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            <Card className="md:col-span-2">
              <CardHeader className="grid gap-1.5">
                <CardTitle>Écart avec le {SENSORS[other].name.toLowerCase()}</CardTitle>
                <CardDescription>Différence moyenne (ce capteur moins l'autre) sur la période</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {gaps.map(({ metric, summary }) => {
                    const config = METRICS[metric];
                    return (
                      <Stat key={metric} className="gap-1 rounded-2xl bg-muted/60 p-3">
                        <StatLabel>{config.label}</StatLabel>
                        <StatValue className="text-lg">
                          {summary ? `${summary.avg > 0 ? "+" : ""}${formatMetric(summary.avg, config)}` : "--"}
                          <span className="ml-1 text-xs font-normal text-muted-foreground">{config.unit}</span>
                        </StatValue>
                      </Stat>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsPanel>

        <TabsPanel value="data" keepMounted={false}>
          <Card className="mt-3">
            <CardContent>
              <MeasuresTable rows={[...periodRows].reverse()} />
            </CardContent>
          </Card>
        </TabsPanel>
      </Tabs>
    </div>
  );
}
