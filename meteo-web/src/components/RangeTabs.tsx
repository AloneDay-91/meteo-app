import { Tabs, TabsIndicator, TabsList, TabsTab } from "@/components/ui/Tabs";
import { RANGES, type RangeKey } from "@/lib/series";

export function RangeTabs({
  value,
  onValueChange,
}: {
  value: RangeKey;
  onValueChange: (value: RangeKey) => void;
}) {
  return (
    <Tabs value={value} onValueChange={(next) => onValueChange(next as RangeKey)}>
      <TabsList aria-label="Choisir une période">
        <TabsIndicator />
        {RANGES.map((range) => (
          <TabsTab key={range.value} value={range.value}>
            {range.label}
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}
