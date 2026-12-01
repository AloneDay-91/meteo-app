import { useCallback, useEffect, useState } from "react";
import { Thermometer, WifiOff } from "lucide-react";
import { AutoRefreshControl } from "@/components/AutoRefreshControl";
import { SensorCard } from "@/components/SensorCard";
import { HistorySection } from "@/components/HistorySection";
import { SensorPage } from "@/components/SensorPage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/Empty";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { Skeleton } from "@/components/ui/Skeleton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { getLatestReadings, getMeasurements } from "@/lib/api";
import { parseUtcTimestamp } from "@/lib/format";
import { useRoute } from "@/lib/route";
import type { LatestReadings, Measurements } from "@/types";

const REFRESH_INTERVAL_SECONDS = 600;

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Chargement des données">
      <div className="flex flex-wrap gap-6">
        {[0, 1].map((key) => (
          <Card key={key} className="min-w-75 flex-1">
            <CardHeader className="grid gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-52" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <Skeleton className="h-24 rounded-2xl" />
                <Skeleton className="h-24 rounded-2xl" />
                <Skeleton className="h-24 rounded-2xl" />
              </div>
              <Skeleton className="h-28 rounded-2xl" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader className="grid gap-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-36" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-62.5 rounded-2xl" />
        </CardContent>
      </Card>
    </div>
  );
}

function App() {
  const [readings, setReadings] = useState<LatestReadings | null>(null);
  const [measurements, setMeasurements] = useState<Measurements | null>(null);
  const [failed, setFailed] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [latest, all] = await Promise.all([getLatestReadings(), getMeasurements()]);
      setReadings(latest);
      setMeasurements(all);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const route = useRoute();
  const lastMeasurement = measurements?.[measurements.length - 1];
  const hasData = readings !== null && measurements !== null;

  return (
    <div className="min-h-screen bg-muted/30 py-10">
      <Container size="md" className="flex flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <a href="#/" className="flex items-center gap-3 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Thermometer className="size-5" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-2xl font-medium tracking-tight">
                Tableau de bord environnemental
              </h1>
              <p className="text-xs text-muted-foreground">
                Capteurs BME680
                {lastMeasurement ? (
                  <>
                    {" · dernière mesure "}
                    <RelativeTime
                      locale="fr"
                      date={parseUtcTimestamp(lastMeasurement.timestamp)}
                    />
                  </>
                ) : null}
              </p>
            </div>
          </a>
          <div className="flex items-center gap-2">
            <AutoRefreshControl intervalSeconds={REFRESH_INTERVAL_SECONDS} onRefresh={loadData} />
            <ThemeToggle />
          </div>
        </header>

        {hasData && failed ? (
          <Alert>
            <WifiOff />
            <AlertTitle>Actualisation impossible</AlertTitle>
            <AlertDescription>
              Les dernières données reçues restent affichées. Nouvel essai à la prochaine actualisation.
            </AlertDescription>
          </Alert>
        ) : null}

        {hasData ? (
          route.name === "sensor" ? (
            <SensorPage
              sensor={route.sensor}
              reading={readings[route.sensor]}
              measurements={measurements}
            />
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap gap-6">
                <SensorCard
                  sensor="sensor1"
                  reading={readings.sensor1}
                  history={measurements.map((m) => ({ timestamp: m.timestamp, ...m.sensor1 }))}
                />
                <SensorCard
                  sensor="sensor2"
                  reading={readings.sensor2}
                  history={measurements.map((m) => ({ timestamp: m.timestamp, ...m.sensor2 }))}
                />
              </div>
              <HistorySection measurements={measurements} />
            </div>
          )
        ) : failed ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <WifiOff />
              </EmptyMedia>
              <EmptyTitle>Connexion impossible</EmptyTitle>
              <EmptyDescription>
                Le serveur de la station météo ne répond pas pour le moment.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" onClick={() => void loadData()}>
                Réessayer
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <DashboardSkeleton />
        )}
      </Container>
    </div>
  );
}

export default App;
