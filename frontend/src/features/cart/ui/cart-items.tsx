import { Photo } from "./photo";


import Link from "next/link";
import { DishCartControl } from "@/features/menu/ui/molecules/dish-cart-control";
import { DishQuantity } from "@/features/menu/ui/atoms/dish-quantity";
import type { MenuItem } from "@/features/menu/schemas/menu.schema";


import { price } from "../checkout";
import { useCart } from "../use-cart";

export type CartMenu = {
  catalog: Record<string, { imageUrl: string | null; available: boolean }>;
  sides: MenuItem[];
};

export function CartItems({ catalog, sides }: CartMenu) {
  const { items, update } = useCart();
  return (
    <>
      <ul className="m-0 list-none p-0">
        {items.map(item => {
          const dish = catalog[item.optionId];
          const available = dish?.available ?? true;
          return (
            <li key={item.optionId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-0 border-b border-solid border-venous-line py-4 sm:gap-4">
              <div className="grid size-14 place-items-center sm:size-20"><Photo url={dish?.imageUrl} /></div>
              <div className="wrap-anywhere">
                <h2 className="m-0 text-base font-extrabold">{item.name}</h2>
                {item.sizeName && <span className="text-sm text-venous-muted">{item.sizeName}</span>}
                {!available && <span className="block text-venous-accent">ناموجود</span>}
                <strong className="mt-1 block text-sm font-medium tabular-nums">{price(item.quantity * item.priceToman)}</strong>
              </div>
                <DishQuantity name={[item.name, item.sizeName].filter(Boolean).join(" ")}
                  quantity={item.quantity} available={available} removeLast
                  onChange={quantity => update({ ...item, isAvailable: available }, quantity)} />
            </li>
          );
        })}
      </ul>
      <Link href="/#menu" className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-venous-muted no-underline hover:text-venous-accent">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5v14" /></svg>
        افزودن غذای بیشتر
      </Link>
      {sides.length > 0 && (
        <section className="mt-5" aria-labelledby="suggested-sides">
          <h2 id="suggested-sides" className="m-0 mb-2 text-base">مخلفات پیشنهادی</h2>
          {sides.map(dish => {
            const option = dish.options.find(option => option.isAvailable);
            if (!option) return null;
            return (
              <div key={dish.id} className="flex items-center gap-2 border-0 border-t border-solid border-venous-line py-2 sm:gap-4">
                <div className="grid size-11 shrink-0 place-items-center"><Photo url={dish.imageUrl} /></div>
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 wrap-anywhere">
                  <strong className="text-sm font-semibold">{dish.name}</strong>
                  <span className="text-xs text-venous-muted sm:text-sm">{price(option.priceToman)}</span>
                </div>
                <DishCartControl dish={dish} compact />
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
