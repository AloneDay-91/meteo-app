import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { formatParisDate, formatParisTime, parisIsoDate } from "@/lib/format";
import type { MeasurementMetrics } from "@/types";

export interface SensorHistoryRow extends MeasurementMetrics {
  timestamp: string;
}

const columns: DataTableColumn<SensorHistoryRow>[] = [
  {
    id: "date",
    header: "Date",
    sortable: true,
    // One value drives both sorting and filtering: the ISO date prefix sorts
    // chronologically, the French date lets users filter on e.g. "août".
    accessor: (row) => `${parisIsoDate(row.timestamp)} ${formatParisDate(row.timestamp)}`,
    cell: (row) => formatParisDate(row.timestamp),
  },
  {
    id: "time",
    header: "Heure",
    sortable: true,
    accessor: (row) => formatParisTime(row.timestamp),
    cell: (row) => formatParisTime(row.timestamp),
  },
  { id: "temperature", header: "Température", sortable: true, align: "end", cell: (row) => `${row.temperature} °C` },
  { id: "humidity", header: "Humidité", sortable: true, align: "end", cell: (row) => `${row.humidity} %` },
  { id: "pressure", header: "Pression", sortable: true, align: "end", cell: (row) => `${row.pressure} hPa` },
  { id: "iaq", header: "Qualité d'air (IAQ)", sortable: true, align: "end", cell: (row) => `${row.iaq}` },
  {
    id: "gas_resistance",
    header: "Résistance gaz",
    sortable: true,
    align: "end",
    cell: (row) => `${row.gas_resistance} kOhms`,
  },
];

/** Every reading of a sensor, newest first. */
export function MeasuresTable({
  rows,
  showIaq = true,
}: {
  rows: SensorHistoryRow[];
  showIaq?: boolean;
}) {
  return (
    <DataTable
      columns={showIaq ? columns : columns.filter((column) => column.id !== "iaq")}
      data={rows}
      getRowId={(row) => row.timestamp}
      pageSize={12}
      filterable
      filterPlaceholder="Filtrer (ex. août)…"
      filterLabel="Filtrer l'historique"
      emptyMessage="Aucune donnée."
      labels={{
        previous: "Page précédente",
        next: "Page suivante",
        page: (page, count, total) => `Page ${page} sur ${count} · ${total} mesures`,
      }}
    />
  );
}
