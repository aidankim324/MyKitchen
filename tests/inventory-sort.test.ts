import { describe, expect, it } from "vitest";
import { compareExpirationDates } from "@/lib/inventory-sort";
import { getItemExpirationStatus } from "@/lib/shelf-life";
import type { KitchenItem } from "@/types/inventory";

function item(id: string, expirationDate: string | null): KitchenItem {
  return {
    id,
    name: id,
    category: "dairy",
    storageLocation: "fridge",
    quantity: 1,
    unit: "count",
    dateBought: "2026-12-01",
    openedDate: null,
    expirationDate,
    notes: null,
    createdAt: "2026-12-01T12:00:00Z",
    updatedAt: "2026-12-01T12:00:00Z",
  };
}

describe("compareExpirationDates", () => {
  it("puts undated items last and sorts them by name", () => {
    const cheese = item("Cheese", null);
    const butter = item("Butter", null);
    const yogurt = item("Yogurt", "2026-12-30");

    expect(compareExpirationDates(cheese, cheese)).toBe(0);
    expect([cheese, yogurt, butter].sort(compareExpirationDates))
      .toEqual([yogurt, butter, cheese]);
  });

  it("breaks same-name, same-date ties by lot ID", () => {
    const first = { ...item("lot-1", "2026-12-22"), name: "Milk" };
    const second = { ...first, id: "lot-2" };

    expect([second, first].sort(compareExpirationDates)).toEqual([first, second]);
    expect(compareExpirationDates(first, second)).toBeLessThan(0);
  });

  it("breaks a tie between an opened deadline and a printed date by name", () => {
    const butter = {
      ...item("lot-2", "2027-01-15"),
      name: "Butter",
      openedDate: "2026-12-15",
    };
    const milk = { ...item("lot-1", "2026-12-22"), name: "Milk" };

    const cheese = item("Cheese", "2026-12-21");

    expect([milk, butter, cheese].sort(compareExpirationDates))
      .toEqual([cheese, butter, milk]);
  });

  it("keeps the same fifth attention item regardless of input order", () => {
    const items = [
      item("Yogurt", "2026-12-23"),
      item("Milk", "2026-12-23"),
      item("Cream", "2026-12-22"),
      item("Cheese", "2026-12-21"),
      item("Butter", "2026-12-20"),
      item("Brie", "2026-12-19"),
      item("Eggs", null),
      item("Gouda", "2027-01-10"),
    ];
    const needsAttention = (entry: KitchenItem) => {
      const status = getItemExpirationStatus(entry, "2026-12-22");
      return status === "expired" || status === "expiring_soon";
    };

    const attention = items.filter(needsAttention).sort(compareExpirationDates);
    const inventory = [...items].reverse().sort(compareExpirationDates);
    const topFive = attention.slice(0, 5);

    expect(attention).toHaveLength(6);
    expect(topFive.map((entry) => entry.id)).toEqual([
      "Brie", "Butter", "Cheese", "Cream", "Milk",
    ]);
    expect(topFive).toEqual(inventory.filter(needsAttention).slice(0, 5));
  });
});
