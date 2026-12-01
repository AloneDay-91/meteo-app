import { ArrowRight, Thermometer, Droplets, Gauge as GaugeIcon, Wind, type LucideIcon } from "lucide-react";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import type { GaugeColor } from "@/components/ui/Gauge";
import { IaqGauge } from "@/components/IaqGauge";
import { Separator } from "@/components/ui/Separator";
import { Sparkline } from "@/components/ui/Sparkline";
import { Stat, StatLabel, StatValue } from "@/components/ui/Stat";
import type { SensorHistoryRow } from "@/components/MeasuresTable";
import { Button } from "@/components/ui/Button";
import { sensorHref } from "@/lib/route";
import { formatValue } from "@/lib/format";
import { METRICS, type MetricKey } from "@/lib/metrics";
import type { SensorMetrics, SensorReading } from "@/types";
import type { SensorKey } from "@/lib/metrics";

// The API sends the IAQ colour as a hex code; map it onto the design system's palette.
const IAQ_COLOR: Record<string, BadgeColor & GaugeColor> = {
  "#28a745": "jade",
  "#17a2b8": "cyan",
  "#ffc107": "orange",
  "#dc3545": "crimson",
};

// ~24 h of readings at one per 10 minutes.
const SPARKLINE_POINTS = 144;

function Metric({
  icon: Icon,
  metric,
  label,
  value,
  unit,
  trend,
}: {
  icon: LucideIcon;
  metric: MetricKey;
  label: string;
  value: number | "--";
  unit: string;
  trend: number[];
}) {
  return (
    <Stat className="gap-2 rounded-2xl bg-muted/60 p-3">
      <StatLabel className="flex items-center gap-1.5">
        <Icon className="size-3.5" strokeWidth={1.75} style={{ color: METRICS[metric].colors.sensor1 }} />
        {label}
      </StatLabel>
      <StatValue className="text-lg">
        {value}
        {value === "--" ? null : (
          <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
        )}
      </StatValue>
      {trend.length > 1 ? (
        <Sparkline
          data={trend}
          color={METRICS[metric].tone === "gray" ? "primary" : METRICS[metric].tone}
          width="100%"
          height={28}
          smooth
          aria-label={`${label} sur les dernières 24 heures`}
        />
      ) : null}
    </Stat>
  );
}

function trendOf(history: SensorHistoryRow[], key: keyof SensorMetrics) {
  return history.slice(-SPARKLINE_POINTS).map((row) => row[key]);
}

export function SensorCard({
  sensor,
  reading,
  history,
}: {
  sensor: SensorKey;
  reading: SensorReading;
  history: SensorHistoryRow[];
}) {
  const tone = IAQ_COLOR[reading.iaq_color];
  const iaq = typeof reading.iaq === "number" ? reading.iaq : null;

  return (
    <Card className="min-w-75 flex-1 text-left">
      <CardHeader className="flex items-start justify-between gap-3">
        <div className="grid gap-1.5">
          <CardTitle>{reading.label}</CardTitle>
          <CardDescription>Capteur environnemental BME680</CardDescription>
        </div>
        <Badge color={tone ?? "gray"}>{reading.iaq_text}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <Metric
            icon={Thermometer}
            metric="temperature"
            label="Température"
            value={reading.temperature}
            unit="°C"
            trend={trendOf(history, "temperature")}
          />
          <Metric
            icon={Droplets}
            metric="humidity"
            label="Humidité"
            value={reading.humidity}
            unit="%"
            trend={trendOf(history, "humidity")}
          />
          <Metric
            icon={GaugeIcon}
            metric="pressure"
            label="Pression"
            value={reading.pressure}
            unit="hPa"
            trend={trendOf(history, "pressure")}
          />
        </div>

        <Separator />

        <div className="flex items-center gap-4">
          {iaq !== null ? <IaqGauge iaq={iaq} /> : null}
          <div className="grid gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Wind className="size-4 text-muted-foreground" strokeWidth={1.75} />
              Qualité de l'air
            </span>
            <p className="text-xs text-muted-foreground">
              {iaq !== null
                ? "Indice IAQ de 0 (air pur) à 500 (très pollué). Résistance du capteur : "
                : "Résistance du capteur de gaz : "}
              {formatValue(reading.gas_resistance, "kOhms")}.
            </p>
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-end">
        <Button variant="secondary" render={<a href={sensorHref(sensor)} />} nativeButton={false}>
          Voir le détail
          <ArrowRight data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  );
}
