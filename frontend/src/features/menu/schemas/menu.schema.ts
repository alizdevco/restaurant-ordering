import { z } from "zod";

const menuOptionSchema = z.object({
  id: z.string().min(1),
  sizeName: z.string().min(1).nullable(),
  priceToman: z.number().int().positive(),
  isAvailable: z.boolean(),
});

const menuItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  options: z.array(menuOptionSchema).min(1),
});
const menuCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  items: z.array(menuItemSchema).min(1),
});
export const getMenuResponseSchema = z.object({
  categories: z.array(menuCategorySchema),
});

export type MenuItem = z.infer<typeof menuItemSchema>;
