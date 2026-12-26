import { z } from "zod";

const orderItem = z.object({
  productId: z.union([z.string().trim().min(1).max(40), z.number().int().positive()]),
  variant: z.string().trim().min(1).max(60),
  quantity: z.number().int().min(1).max(99),
}).strict();

const customer = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(24),
  email: z.email().trim().toLowerCase().max(254).optional().or(z.literal("")),
  whatsappOptIn: z.boolean().default(false),
}).strict();

const deliveryAddress = z.object({
  address: z.string().trim().min(3).max(300),
  landmark: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().regex(/^\d{6}$/),
}).strict();

const dineIn = z.object({
  tableNumber: z.string().trim().min(1).max(30),
  guests: z.number().int().min(1).max(8),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  visitTime: z.string().regex(/^\d{1,2}:\d{2}\s*(AM|PM)$/i),
}).strict();

export const createOrderSchema = z.object({
  customer,
  orderType: z.enum(["delivery", "dine-in", "DELIVERY", "DINE_IN"]),
  payment: z.enum(["cod", "at_cafe", "razorpay", "COD", "AT_CAFE", "RAZORPAY"]).default("cod"),
  items: z.array(orderItem).min(1).max(100),
  deliveryAddress: deliveryAddress.optional(),
  dineIn: dineIn.optional(),
}).strict().superRefine((value, context) => {
  const delivery = value.orderType.toLowerCase() === "delivery";
  if (delivery && !value.deliveryAddress) context.addIssue({ code: "custom", path: ["deliveryAddress"], message: "Delivery address is required." });
  if (!delivery && !value.dineIn) context.addIssue({ code: "custom", path: ["dineIn"], message: "Dine-in reservation details are required." });
  if (delivery && value.payment.toLowerCase() === "at_cafe") context.addIssue({ code: "custom", path: ["payment"], message: "Pay-at-café is only available for dine-in orders." });
  if (!delivery && value.payment.toLowerCase() === "cod") context.addIssue({ code: "custom", path: ["payment"], message: "Dine-in orders use pay-at-café." });
});

export const orderStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"]),
  note: z.string().trim().max(200).optional().default(""),
}).strict();
