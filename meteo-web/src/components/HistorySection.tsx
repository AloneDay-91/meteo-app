import * as React from "react";
import { MetricChart } from "@/components/MetricChart";
import { RangeTabs } from "@/components/RangeTabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Tabs, TabsIndicator, TabsList, TabsTab } from "@/components/ui/Tabs";
import { METRICS, availableMetrics, type MetricKey } from "@/lib/metrics";
import { downsample, filterByRange, rangeDays, type RangeKey } from "@/lib/series";
import type { Measurements } from "@/types";

const MAX_POINTS = 240;
const MAX_BARS = 48;

/** Overview chart: both sensors compared, one tab per metric, each in its own colour. */
export function HistorySection({ measurements }: { measurements: Measurements }) {
  const [metric, setMetric] = React.useState<MetricKey>("temperature");
  const [range, setRange] = React.useState<RangeKey>("7d");
  const metrics = React.useMemo(() => availableMetrics(measurements), [measurements]);
  const config = METRICS[metric];
  const days = rangeDays(range);

  const data = React.useMemo(() => {
    const series = measurements.map((m) => ({
      timestamp: m.timestamp,
      sensor1: m.sensor1[metric],
      sensor2: m.sensor2[metric],
    }));
    return downsample(filterByRange(series, days), config.variant === "bar" ? MAX_BARS : MAX_POINTS);
  }, [measurements, metric, days, config.variant]);

  return (
    <Card>
      <CardHeader className="grid gap-1.5">
        <CardTitle>Historique comparé</CardTitle>
        <CardDescription>
          {config.label} ({config.unit}) · les deux capteurs sur la même période
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={metric} onValueChange={(next) => setMetric(next as MetricKey)}>
            <TabsList variant="line" color={config.tone} aria-label="Choisir une mesure">
              <TabsIndicator />
              {metrics.map((key) => (
                <TabsTab key={key} value={key}>
                  {METRICS[key].label}
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>
          <RangeTabs value={range} onValueChange={setRange} />
        </div>
        <MetricChart metric={metric} data={data} sensors={["sensor1", "sensor2"]} days={days} />
      </CardContent>
    </Card>
  );
}
