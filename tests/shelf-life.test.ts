import { describe, expect, it } from "vitest";
import { ITEM_CATEGORIES } from "@/validations/item";
import { addDaysToDateOnly } from "@/lib/dates";
import {
  OPENED_SHELF_LIFE_DAYS,
  getEffectiveExpiration,
  getItemExpirationStatus,
} from "@/lib/shelf-life";
import type { KitchenItem } from "@/types/inventory";

const milk = {
  category: "dairy",
  storageLocation: "fridge",
  openedDate: "2026-07-01",
  expirationDate: "2026-07-20",
} satisfies Pick<
  KitchenItem,
  | "category"
  | "storageLocation"
  | "openedDate"
  | "expirationDate"
>;

describe("addDaysToDateOnly", () => {
  it("adds days across month and year ends", () => {
    expect(
      addDaysToDateOnly("2026-07-30", 3)
    ).toBe("2026-08-02");

    expect(
      addDaysToDateOnly("2026-12-30", 3)
    ).toBe("2027-01-02");
  });

  it("handles a leap day", () => {
    expect(
      addDaysToDateOnly("2028-02-28", 1)
    ).toBe("2028-02-29");
  });

  it("rejects an invalid date", () => {
    expect(() =>
      addDaysToDateOnly("2026-02-30", 1)
    ).toThrow();
  });
});

describe("OPENED_SHELF_LIFE_DAYS", () => {
  it("has an entry for every category", () => {
    expect(
      Object.keys(OPENED_SHELF_LIFE_DAYS).sort()
    ).toEqual([...ITEM_CATEGORIES].sort());
  });
});

describe("getEffectiveExpiration", () => {
  it("uses the opened deadline when it comes before the printed date", () => {
    expect(getEffectiveExpiration(milk)).toEqual({
      date: "2026-07-08",
      source: "opened",
    });
  });

  it("uses the printed date when it comes first", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        expirationDate: "2026-07-05",
      })
    ).toEqual({
      date: "2026-07-05",
      source: "printed",
    });
  });

  it("reports the printed date when both fall on the same day", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        expirationDate: "2026-07-08",
      })
    ).toEqual({
      date: "2026-07-08",
      source: "printed",
    });
  });

  it("uses the opened deadline when there is no printed date", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        expirationDate: null,
      })
    ).toEqual({
      date: "2026-07-08",
      source: "opened",
    });
  });

  it("uses the printed date for an unopened item", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        openedDate: null,
      })
    ).toEqual({
      date: "2026-07-20",
      source: "printed",
    });
  });

  it("ignores the opened date for freezer items", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        storageLocation: "freezer",
      })
    ).toEqual({
      date: "2026-07-20",
      source: "printed",
    });
  });

  it("ignores the opened date for categories without a shelf life", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        category: "canned_goods",
      })
    ).toEqual({
      date: "2026-07-20",
      source: "printed",
    });
  });

  it("returns no date when nothing applies", () => {
    expect(
      getEffectiveExpiration({
        ...milk,
        category: "spices",
        expirationDate: null,
      })
    ).toEqual({ date: null, source: null });
  });
});

describe("getItemExpirationStatus", () => {
  it("flags an opened deadline only when 2 or fewer days are left", () => {
    expect(
      getItemExpirationStatus(milk, "2026-07-01")
    ).toBe("fresh");

    expect(
      getItemExpirationStatus(milk, "2026-07-05")
    ).toBe("fresh");

    expect(
      getItemExpirationStatus(milk, "2026-07-06")
    ).toBe("expiring_soon");
  });

  it("applies the 2-day window when there is no printed date", () => {
    const unlabeled = { ...milk, expirationDate: null };

    expect(
      getItemExpirationStatus(unlabeled, "2026-07-05")
    ).toBe("fresh");

    expect(
      getItemExpirationStatus(unlabeled, "2026-07-06")
    ).toBe("expiring_soon");
  });

  it("keeps the 7-day window for the printed date after opening", () => {
    const printedSoon = {
      ...milk,
      expirationDate: "2026-07-09",
    };

    expect(
      getItemExpirationStatus(
        { ...printedSoon, openedDate: null },
        "2026-07-02"
      )
    ).toBe("expiring_soon");

    expect(
      getItemExpirationStatus(printedSoon, "2026-07-02")
    ).toBe("expiring_soon");
  });

  it("expires the day after the opened deadline", () => {
    expect(
      getItemExpirationStatus(milk, "2026-07-08")
    ).toBe("expiring_soon");

    expect(
      getItemExpirationStatus(milk, "2026-07-09")
    ).toBe("expired");
  });

  it("is no_date for an unopened item without a printed date", () => {
    expect(
      getItemExpirationStatus(
        { ...milk, openedDate: null, expirationDate: null },
        "2026-07-02"
      )
    ).toBe("no_date");
  });
});
