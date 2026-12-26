import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase().max(254),
  phone: z.string().trim().min(10).max(24),
}).strict();

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  recipientName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(24),
  address: z.string().trim().min(3).max(300),
  landmark: z.string().trim().max(120).default(""),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().regex(/^\d{6}$/),
  isDefault: z.boolean().default(false),
}).strict();

export const addressUpdateSchema = addressSchema.partial().strict();

export const userActiveSchema = z.object({
  isActive: z.boolean(),
}).strict();
