import { z } from "zod";

export const reservationSchema = z.object({
  tableNumber: z.string().trim().min(1).max(30),
  guests: z.number().int().min(1).max(8),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  visitTime: z.string().regex(/^\d{1,2}:\d{2}\s*(AM|PM)$/i),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(10).max(24),
  }).strict().optional(),
}).strict();

export const availabilityQuerySchema = z.object({
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  visitTime: z.string().regex(/^\d{1,2}:\d{2}\s*(AM|PM)$/i),
  guests: z.coerce.number().int().min(1).max(8).default(2),
}).strict();
