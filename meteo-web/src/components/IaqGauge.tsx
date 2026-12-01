import { Gauge, type GaugeColor } from "@/components/ui/Gauge";

// The arc fills as the air gets cleaner, so it reads like a battery: the IAQ
// index itself runs the other way (0 = pure air), and anything past 300 is capped.
const ARC_MAX = 300;
const ARC_THRESHOLDS: { from: number; color: GaugeColor }[] = [
  { from: ARC_MAX - 150, color: "orange" }, // IAQ <= 150
  { from: ARC_MAX - 100, color: "cyan" }, //   IAQ <= 100
  { from: ARC_MAX - 50, color: "jade" }, //    IAQ <= 50
];

export function IaqGauge({
  iaq,
  size = 112,
  thickness = 10,
}: {
  iaq: number;
  size?: number;
  thickness?: number;
}) {
  return (
    <Gauge
      size={size}
      thickness={thickness}
      value={ARC_MAX - Math.min(iaq, ARC_MAX)}
      min={0}
      max={ARC_MAX}
      color="crimson"
      thresholds={ARC_THRESHOLDS}
      format={() => iaq}
      label="IAQ"
      aria-label={`Indice de qualité de l'air : ${iaq} sur 500, plus bas est meilleur`}
    />
  );
}
