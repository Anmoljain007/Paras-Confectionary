import { z } from "zod";

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(40),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  label: z.string().trim().max(80).default("A Paras collection"),
  icon: z.string().trim().max(8).default("✦"),
  image: z.string().trim().max(2048).optional(),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isActive: z.boolean().default(true),
}).strict();

export const categoryUpdateSchema = categoryInputSchema.partial().strict();
