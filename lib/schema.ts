import { Role } from "@/prisma/client/enums";
import { z } from "zod";

export const signUpSchema = z.object({
  role: z.enum(Role).optional(),
  email: z.string().email({ message: "Invalid email address" }),
  firstName: z.string().min(1, { message: "First name is required" }),
  lastName: z.string().min(1, { message: "Last name is required" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters long" }),
});

export type SignUpData = z.infer<typeof signUpSchema>;

export const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

export type LoginData = z.infer<typeof loginSchema>;

export const CartAddSchema = z.object({
  productId: z.string(),
  variantId: z.string(),
  quantity: z.number().min(1),
  customData: z.any().optional(),
});
export type CartAddData = z.infer<typeof CartAddSchema>;
