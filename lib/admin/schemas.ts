import { z } from "zod";
import { isGumroadProductUrl } from "@/lib/checkout";

export const bookSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Book id is required.")
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only."),
  title: z.string().trim().min(1, "Title is required."),
  subtitle: z.string().trim().min(1, "Subtitle is required."),
  price: z.number().finite("Price must be a number.").min(0, "Price cannot be negative."),
  compareAt: z
    .number()
    .finite("Compare-at price must be a number.")
    .min(0, "Compare-at price cannot be negative.")
    .optional(),
  format: z.string().trim().min(1, "Format is required."),
  size: z.string().trim().min(1, "Size is required."),
  icon: z.string().trim().min(1, "Icon is required."),
  featured: z.boolean(),
  calculatorIds: z.array(z.string()),
  chapters: z.array(z.string()),
  includes: z.array(z.string()),
  status: z.enum(["draft", "published", "archived"]),
  sortOrder: z
    .number()
    .finite("Sort order must be a number.")
    .int("Sort order must be a whole number.")
    .min(0, "Sort order cannot be negative."),
  gumroadUrl: z
    .string()
    .refine(isGumroadProductUrl, "Enter a valid Gumroad product URL.")
    .optional(),
  seoTitle: z.string().trim().max(60, "Keep the SEO title under 60 characters.").optional(),
  seoDescription: z
    .string()
    .trim()
    .max(160, "Keep the meta description under 160 characters.")
    .optional(),
  focusKeyword: z.string().trim().max(80, "Keep the focus keyword under 80 characters.").optional(),
}).refine((value) => value.compareAt === undefined || value.compareAt > value.price, {
  path: ["compareAt"],
  message: "Compare-at price must be higher than the price.",
});
