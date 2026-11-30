import {
  addDaysToDateOnly,
  getExpirationStatus,
} from "@/lib/dates";
import type {
  ExpirationStatus,
  ItemCategory,
  KitchenItem,
} from "@/types/inventory";

// Rough "use within N days of opening" guesses, not food-safety guidance.
// A category with `null` is judged by its printed date only.
export const OPENED_SHELF_LIFE_DAYS: Record<
  ItemCategory,
  number | null
> = {
  produce: 5,
  dairy: 7,
  meat: 3,
  seafood: 2,
  frozen: null,
  grains: null,
  canned_goods: null,
  snacks: null,
  beverages: 7,
  condiments: 30,
  spices: null,
  baking: null,
  household: null,
  leftovers: 4,
  other: null,
};

type FreshnessInput = Pick<
  KitchenItem,
  | "category"
  | "storageLocation"
  | "openedDate"
  | "expirationDate"
>;

// The date an item should be used by: the printed expiration date, or the
// opened date plus the category's shelf life, whichever comes first.
export function getEffectiveExpiration(
  item: FreshnessInput
): {
  date: string | null;
  source: "printed" | "opened" | null;
} {
  const shelfLifeDays =
    OPENED_SHELF_LIFE_DAYS[item.category];

  const openedExpiration =
    item.openedDate &&
    shelfLifeDays !== null &&
    item.storageLocation !== "freezer"
      ? addDaysToDateOnly(
          item.openedDate,
          shelfLifeDays
        )
      : null;

  if (
    openedExpiration &&
    (!item.expirationDate ||
      openedExpiration < item.expirationDate)
  ) {
    return {
      date: openedExpiration,
      source: "opened",
    };
  }

  return item.expirationDate
    ? { date: item.expirationDate, source: "printed" }
    : { date: null, source: null };
}

export function getItemExpirationStatus(
  item: FreshnessInput,
  today: string
): ExpirationStatus {
  return getExpirationStatus(
    getEffectiveExpiration(item).date,
    today
  );
}
