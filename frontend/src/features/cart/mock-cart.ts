import { z } from "zod";

export const maxQuantity = 999;
export const lineSchema = z.object({
  optionId: z.string().min(1),
  name: z.string().min(1),
  sizeName: z.string().nullable(),
  priceToman: z.number().int().positive(),
  quantity: z.number().int().min(1).max(maxQuantity),
});

export type CartLine = z.infer<typeof lineSchema>;
type CartChoice = Omit<CartLine, "quantity"> & { isAvailable: boolean };

export function setCartItem(items: CartLine[], choice: CartChoice, quantity: number) {
  const { optionId, name, sizeName, priceToman } = choice;
  const previous = items.find(item => item.optionId === optionId)?.quantity ?? 0;
  if (quantity === previous || (!choice.isAvailable && quantity > previous)) return items;
  if (quantity === 0) return items.filter(item => item.optionId !== optionId);

  const line = lineSchema.safeParse({ optionId, name, sizeName, priceToman, quantity });
  if (!line.success) return items;
  return previous
    ? items.map(item => item.optionId === optionId ? line.data : item)
    : [...items, line.data];
}

export function cartTotals(items: readonly CartLine[]) {
  return items.reduce((total, item) => ({
    quantity: total.quantity + item.quantity,
    subtotalToman: total.subtotalToman + item.priceToman * item.quantity,
  }), { quantity: 0, subtotalToman: 0 });
}

export const storageKey = "venous:demo-cart:v1";

export function loadCart(): CartLine[] {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    const result = lineSchema.array().safeParse(data);
    if (!result.success) return [];
    return [...new Map(result.data.map(item => [item.optionId, item])).values()];
  } catch {
    return [];
  }
}

export function saveCart(items: CartLine[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}
