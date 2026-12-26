import { z } from "zod";

const imageReference = z.string().trim().min(1).max(2048).refine((value) => {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Use an HTTPS image URL or a same-origin path.");

const nutritionInput = z.object({
  servingSize: z.string().trim().min(1).max(80),
  energyKcal: z.number().min(0).max(5000),
  proteinG: z.number().min(0).max(1000),
  carbohydratesG: z.number().min(0).max(1000),
  totalSugarsG: z.number().min(0).max(1000),
  addedSugarsG: z.number().min(0).max(1000),
  totalFatG: z.number().min(0).max(1000),
  saturatedFatG: z.number().min(0).max(1000),
  transFatG: z.number().min(0).max(1000),
  dietaryFibreG: z.number().min(0).max(1000),
  sodiumMg: z.number().min(0).max(100000),
  estimated: z.boolean().default(true),
  disclaimer: z.string().trim().min(10).max(800),
}).strict();

const variantInput = z.object({
  label: z.string().trim().min(1).max(60),
  sku: z.string().trim().max(40).optional(),
  price: z.number().int().min(1).max(100000),
  isDefault: z.boolean().default(false),
}).strict();

export const productInputSchema = z.object({
  legacyId: z.number().int().min(1).optional(),
  sku: z.string().trim().max(40).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  name: z.string().trim().min(2).max(80),
  categoryId: z.string().regex(/^[a-f\d]{24}$/i),
  badge: z.string().trim().max(40).default("FRESHLY MADE"),
  description: z.string().trim().min(1).max(240),
  ingredients: z.string().trim().max(2000).default("Please contact the store for confirmed ingredient details."),
  allergens: z.string().trim().max(1000).default("Please contact the store before ordering if you have a food allergy."),
  image: imageReference,
  images: z.array(imageReference).max(8).default([]),
  note: z.string().trim().max(500).default(""),
  isActive: z.boolean().default(true),
  stock: z.number().int().min(0).max(999).optional(),
  variants: z.array(variantInput).min(1).max(12),
  nutrition: nutritionInput.optional(),
}).strict();

export const productUpdateSchema = productInputSchema.omit({ legacyId: true }).partial().extend({
  categoryId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
}).strict();

export const stockAdjustmentSchema = z.object({
  quantity: z.number().int().min(0).max(999),
  note: z.string().trim().max(200).default("Admin stock adjustment"),
}).strict();
