import { describe, expect, it } from "vitest";
import { getGuestInventory } from "@/lib/guest-inventory";
import {
  getItemVisual,
  getSuggestedItemImage,
} from "@/lib/item-images";

describe("getSuggestedItemImage", () => {
  it("matches a basic item name", () => {
    expect(getSuggestedItemImage("Milk")).toEqual({
      src: "/item-images/milk.svg",
      matchedName: "milk",
    });
  });

  it("matches an item name containing descriptive words", () => {
    expect(
      getSuggestedItemImage("Organic Whole Milk")
    ).toEqual({
      src: "/item-images/milk.svg",
      matchedName: "milk",
    });
  });

  it("matches plural item names", () => {
    expect(getSuggestedItemImage("Large Brown Eggs")).toEqual({
      src: "/item-images/eggs.svg",
      matchedName: "eggs",
    });
  });

  it("matches a more specific food description", () => {
    expect(
      getSuggestedItemImage("Boneless Chicken Thighs")
    ).toEqual({
      src: "/item-images/chicken.svg",
      matchedName: "chicken",
    });
  });

  it("does not treat a partial word as a match", () => {
    expect(getSuggestedItemImage("Milkshake")).toBeNull();
  });

  it("returns null when no suggestion exists", () => {
    expect(
      getSuggestedItemImage("Chocolate Cake")
    ).toBeNull();
  });

  it("returns null for an empty item name", () => {
    expect(getSuggestedItemImage("   ")).toBeNull();
  });
});

const emoji = (value: string, label: string | null) => ({
  kind: "emoji",
  emoji: value,
  label,
});

const image = (name: string) => ({
  kind: "image",
  src: `/item-images/${name}.svg`,
  matchedName: name,
});

describe("getItemVisual", () => {
  it("gives every guest item its expected visual", () => {
    const expected: Record<string, unknown> = {
      "2% Milk": image("milk"),
      "Greek Yogurt": image("yogurt"),
      Eggs: image("eggs"),
      "Parmesan Cheese": image("cheese"),
      "Baby Spinach": emoji("🥬", "spinach"),
      Strawberries: emoji("🍓", "strawberries"),
      "Chicken Breasts": image("chicken"),
      "Orange Juice": emoji("🧃", "juice"),
      Salsa: emoji("🫙", null),
      "Leftover Pasta": emoji("🍝", "pasta"),
      "Ribeye Steaks": emoji("🥩", "steaks"),
      "Frozen Blueberries": emoji("🫐", "blueberries"),
      "Salmon Fillets": emoji("🐟", "salmon"),
      "Frozen Pizza": emoji("🍕", "pizza"),
      "Vanilla Ice Cream": emoji("🍨", "ice cream"),
      "Frozen Peas": emoji("🫛", "peas"),
      "Brown Rice": image("rice"),
      Pasta: emoji("🍝", "pasta"),
      "Black Beans": emoji("🫘", "beans"),
      "Tomato Soup": emoji("🍲", "soup"),
      "Peanut Butter": emoji("🥜", "peanut butter"),
      Coke: emoji("🥤", "coke"),
      "Japanese Curry Blocks": emoji("🍛", "curry"),
      "All-Purpose Flour": emoji("🧁", null),
      "Olive Oil": emoji("🫒", "olive oil"),
    };

    const items = getGuestInventory("2025-01-15");

    expect(items).toHaveLength(25);

    for (const item of items) {
      expect(
        getItemVisual(item.name, item.category),
        item.name
      ).toEqual(expected[item.name]);
    }
  });

  it("prefers multi-word phrases over their parts", () => {
    expect(getItemVisual("Peanut Butter", "condiments")).toMatchObject({ emoji: "🥜" });
    expect(getItemVisual("Butter", "dairy")).toMatchObject({ emoji: "🧈" });
    expect(getItemVisual("Ice Cream", "frozen")).toMatchObject({ emoji: "🍨" });
    expect(getItemVisual("Cream", "dairy")).toMatchObject({ emoji: "🥛" });
    expect(getItemVisual("Sweet Potatoes", "produce")).toMatchObject({ emoji: "🍠" });
    expect(getItemVisual("Potatoes", "produce")).toMatchObject({ emoji: "🥔" });
    expect(getItemVisual("Hot Sauce", "condiments")).toMatchObject({ emoji: "🌶️" });
  });

  it("matches singular and plural forms", () => {
    expect(getItemVisual("Carrot", "produce")).toMatchObject({ emoji: "🥕" });
    expect(getItemVisual("Carrots", "produce")).toMatchObject({ emoji: "🥕" });
    expect(getItemVisual("Cherry", "produce")).toMatchObject({ emoji: "🍒" });
    expect(getItemVisual("Cherries", "produce")).toMatchObject({ emoji: "🍒" });
  });

  it("matches whole words only", () => {
    expect(getItemVisual("Pineapple", "produce")).toMatchObject({ kind: "emoji", emoji: "🍍" });
    expect(getItemVisual("Grapefruit", "produce")).toEqual(emoji("🥬", null));
    expect(getItemVisual("Grapes", "produce")).toMatchObject({ emoji: "🍇" });
    expect(getItemVisual("Peasant Bread Mix", "baking")).toEqual(image("bread"));
  });

  it("ignores case, punctuation, and extra whitespace", () => {
    expect(getItemVisual("  BLUEBERRIES  ", "produce")).toMatchObject({ emoji: "🫐" });
    expect(getItemVisual("Ice   cream!", "frozen")).toMatchObject({ emoji: "🍨" });
  });

  it("picks the item named last, not the first food word", () => {
    const cases: [string, unknown][] = [
      ["Tomato Soup", emoji("🍲", "soup")],
      ["Orange Juice", emoji("🧃", "juice")],
      ["Apple Juice", emoji("🧃", "juice")],
      ["Egg Noodles", emoji("🍜", "noodles")],
      ["Chicken Wings", emoji("🍗", "chicken wings")],
      ["Rice Noodles", emoji("🍜", "noodles")],
      ["Strawberry Yogurt", image("yogurt")],
      ["Apple Pie", emoji("🥧", "pie")],
      ["Peanut Butter Cookies", emoji("🍪", "cookies")],
      ["Peanut Butter", emoji("🥜", "peanut butter")],
      ["Vanilla Ice Cream", emoji("🍨", "ice cream")],
      ["Chicken Breasts", image("chicken")],
      ["Brown Rice", image("rice")],
    ];

    for (const [name, expected] of cases) {
      expect(getItemVisual(name, "other"), name).toEqual(expected);
    }
  });

  it("falls back to the category emoji when nothing matches", () => {
    expect(getItemVisual("Mystery Item", "snacks")).toEqual(emoji("🍿", null));
    expect(getItemVisual("", "leftovers")).toEqual(emoji("🍱", null));
    expect(getItemVisual("Mystery Item", "unknown")).toEqual(emoji("🍽️", null));
  });
});
