import { z } from "zod";

const imageReference = z.string().trim().min(1).max(2048).refine((value) => {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Use an HTTPS image URL or a same-origin path.");

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(40),
  label: z.string().trim().max(80).default("A Paras collection"),
  icon: z.string().trim().max(8).default("✦"),
  image: imageReference.default("/dessert-placeholder.svg"),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isActive: z.boolean().default(true),
}).strict();

export const categoryUpdateSchema = categorySchema.partial().strict();
