import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function AutoRefreshControl({
  intervalSeconds,
  onRefresh,
}: {
  intervalSeconds: number;
  onRefresh: () => Promise<void> | void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(intervalSeconds);
  const [refreshing, setRefreshing] = useState(false);

  // Only this small component re-renders every second, never the dashboard.
  useEffect(() => {
    const tick = setInterval(() => setSecondsLeft((current) => current - 1), 1000);
    return () => clearInterval(tick);
  }, []);

  async function refresh() {
    setSecondsLeft(intervalSeconds);
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (secondsLeft <= 0) {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      void refresh();
    }
  }, [secondsLeft]); // eslint-disable-line react-hooks/exhaustive-deps

  const minutes = Math.max(0, Math.floor(secondsLeft / 60));
  const seconds = Math.max(0, secondsLeft % 60);

  return (
    <div className="flex items-center gap-3">
      <span
        className="hidden text-xs text-muted-foreground tabular-nums sm:inline"
        aria-live="off"
      >
        Prochaine actualisation dans {minutes}:{seconds.toString().padStart(2, "0")}
      </span>
      <Button variant="outline" loading={refreshing} onClick={refresh}>
        {refreshing ? null : <RefreshCw data-icon="inline-start" strokeWidth={1.75} />}
        Actualiser
      </Button>
    </div>
  );
}
