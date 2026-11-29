import { z } from "zod";

export const STORAGE_LOCATIONS = ["fridge", "freezer", "pantry"] as const;

export const ITEM_CATEGORIES = [
  "produce",
  "dairy",
  "meat",
  "seafood",
  "frozen",
  "grains",
  "canned_goods",
  "snacks",
  "beverages",
  "condiments",
  "spices",
  "baking",
  "household",
  "leftovers",
  "other",
] as const;

export const UNITS = [
  "count",
  "oz",
  "lb",
  "g",
  "kg",
  "ml",
  "l",
  "cup",
  "tbsp",
  "tsp",
  "pint",
  "quart",
  "gallon",
  "package",
  "can",
  "bottle",
  "box",
  "bag",
  "jar",
] as const;

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_REGEX.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function emptyStringToNull(value: unknown) {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
}

const dateOnlySchema = z
  .string()
  .regex(DATE_ONLY_REGEX, "Use YYYY-MM-DD format.")
  .refine(isValidDateOnly, "Invalid calendar date.");

// Well under the DECIMAL(10, 2) column limit, so repeated quick adjustments
// can't overflow it. The quantity adjustment SQL clamps to the same limit.
export const MAX_QUANTITY = 1_000_000;

const QUANTITY_CHANGE_RANGE_MESSAGE =
  "Quantity change must be between -1,000,000 and 1,000,000.";

const quantitySchema = z
  .number({
    message: "Quantity is required.",
  })
  .finite("Quantity must be a valid number.")
  .min(0, "Quantity cannot be negative.")
  .max(MAX_QUANTITY, "Quantity must be 1,000,000 or less.")
  .multipleOf(0.01, "Quantity can have at most two decimal places.");

type ItemDates = {
  dateBought?: string;
  openedDate?: string | null;
  expirationDate?: string | null;
};

// YYYY-MM-DD strings compare correctly as text.
function checkDateOrder(dates: ItemDates, context: z.RefinementCtx) {
  if (!dates.dateBought) {
    return;
  }

  if (dates.openedDate && dates.openedDate < dates.dateBought) {
    context.addIssue({
      code: "custom",
      path: ["openedDate"],
      message: "Opened date cannot be before the date bought.",
    });
  }

  if (dates.expirationDate && dates.expirationDate < dates.dateBought) {
    context.addIssue({
      code: "custom",
      path: ["expirationDate"],
      message: "Expiration date cannot be before the date bought.",
    });
  }
}

const kitchenItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name must be 100 characters or fewer."),

  category: z.enum(ITEM_CATEGORIES, {
    message: "Category is required.",
  }),

  storageLocation: z.enum(STORAGE_LOCATIONS, {
    message: "Storage location must be fridge, freezer, or pantry.",
  }),

  quantity: quantitySchema,

  unit: z.enum(UNITS, {
    message: "Unit is required.",
  }),

  dateBought: dateOnlySchema,

  openedDate: z.preprocess(
    emptyStringToNull,
    dateOnlySchema.nullable().optional()
  ),

  expirationDate: z.preprocess(
    emptyStringToNull,
    dateOnlySchema.nullable().optional()
  ),

  notes: z.preprocess(
    emptyStringToNull,
    z
      .string()
      .trim()
      .max(1000, "Notes must be 1000 characters or fewer.")
      .nullable()
      .optional()
  ),
});

export const createKitchenItemSchema =
  kitchenItemSchema.superRefine(checkDateOrder);

// Partial updates are checked only when the request includes the bought date
// alongside the other date. The edit form always sends every field.
export const updateKitchenItemSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required.")
      .max(100, "Name must be 100 characters or fewer.")
      .optional(),

    category: z.enum(ITEM_CATEGORIES).optional(),

    storageLocation: z.enum(STORAGE_LOCATIONS).optional(),

    quantity: quantitySchema.optional(),

    quantityChange: z
      .number()
      .finite("Quantity change must be a valid number.")
      .min(-MAX_QUANTITY, QUANTITY_CHANGE_RANGE_MESSAGE)
      .max(MAX_QUANTITY, QUANTITY_CHANGE_RANGE_MESSAGE)
      .multipleOf(
        0.01,
        "Quantity change can have at most two decimal places."
      )
      .refine((value) => value !== 0, "Quantity change cannot be zero.")
      .optional(),

    unit: z.enum(UNITS).optional(),

    dateBought: dateOnlySchema.optional(),

    openedDate: z.preprocess(
      emptyStringToNull,
      dateOnlySchema.nullable().optional()
    ),

    expirationDate: z.preprocess(
      emptyStringToNull,
      dateOnlySchema.nullable().optional()
    ),

    notes: z.preprocess(
      emptyStringToNull,
      z
        .string()
        .trim()
        .max(1000, "Notes must be 1000 characters or fewer.")
        .nullable()
        .optional()
    ),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  })
  .refine(
    (data) =>
      data.quantityChange === undefined || Object.keys(data).length === 1,
    {
      message: "Quantity change cannot be combined with other fields.",
      path: ["quantityChange"],
    }
  )
  .superRefine(checkDateOrder);

export const kitchenItemFormSchema = kitchenItemSchema
  .extend({
    quantity: z
      .string()
      .trim()
      .min(1, "Quantity is required.")
      .transform((value) => Number(value))
      .pipe(quantitySchema),
  })
  .superRefine(checkDateOrder);

export type CreateKitchenItemInput = z.infer<typeof createKitchenItemSchema>;
export type UpdateKitchenItemInput = z.infer<typeof updateKitchenItemSchema>;
export type KitchenItemFormInput = z.infer<typeof kitchenItemFormSchema>;
