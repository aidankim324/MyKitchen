import { getEffectiveExpiration } from "@/lib/shelf-life";
import type { KitchenItem } from "@/types/inventory";

export function compareExpirationDates(first: KitchenItem, second: KitchenItem) {
  const a = getEffectiveExpiration(first).date;
  const b = getEffectiveExpiration(second).date;

  if (a !== b) {
    if (a === null) return 1;
    if (b === null) return -1;
    return a < b ? -1 : 1;
  }

  const byName = first.name.localeCompare(second.name, "en-US");
  if (byName !== 0) return byName;
  if (first.id === second.id) return 0;
  return first.id < second.id ? -1 : 1;
}
