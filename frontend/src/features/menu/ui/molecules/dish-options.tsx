import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useCart } from "@/features/cart/use-cart";
import { getMenuImage } from "@/shared/config/menu-image";
import type { MenuItem } from "../../schemas/menu.schema";
import { DishQuantity } from "../atoms/dish-quantity";

type Option = MenuItem["options"][number];
type Props = {
  dish: MenuItem;
  onSave: (option: Option, quantity: number) => void;
  onClose: () => void;
};

export function DishOptions({ dish, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const items = useCart(state => state.items);
  const quantityOf = (option: Option) =>
    items.find(item => item.optionId === option.id)?.quantity ?? 0;
  const [selected, select] = useState(() => dish.options.find(quantityOf) ??
    dish.options.find(option => option.isAvailable) ?? dish.options[0]);
  const [quantity, setQuantity] = useState(() => quantityOf(selected) || 1);
  const photo = getMenuImage(dish.imageUrl);
  const current = quantityOf(selected);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={dish.name}
      onCancel={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 mx-auto mt-auto mb-0 box-border max-h-[90dvh] w-full max-w-lg overscroll-contain rounded-t-3xl border-0 bg-venous-surface p-0 text-venous-ink backdrop:bg-black/50 md:my-auto md:rounded-3xl"
    >
      <div className="p-5">
        <div className="flex items-center gap-3">
          {photo && <Image {...photo} width={72} height={72} alt="" className="rounded-lg object-cover" />}
          <h2 className="m-0 grow text-xl">{dish.name}</h2>
          <button type="button" aria-label="بستن" onClick={onClose} className="size-11 cursor-pointer rounded-full border-0 bg-venous-line text-xl">×</button>
        </div>
        {dish.description && <p className="text-sm leading-7 text-venous-muted">{dish.description}</p>}
        <fieldset className="m-0 mt-4 border-0 p-0">
          <legend className="mb-2 font-bold">انتخاب گزینه</legend>
          {dish.options.map((option, index) => {
            const count = quantityOf(option);
            return (
              <label key={option.id} className="flex min-h-12 cursor-pointer items-center gap-2 text-sm has-disabled:opacity-60">
                <input type="radio" name="option" className="accent-venous-accent"
                  disabled={!option.isAvailable && !count} checked={selected.id === option.id}
                  onChange={() => { select(option); setQuantity(count || 1); }} />
                <span className="grow">
                  {option.sizeName ?? `گزینهٔ ${(index + 1).toLocaleString("fa-IR")}`}
                  {count > 0 && ` (در سبد: ${count.toLocaleString("fa-IR")})`}
                </span>
                {option.isAvailable ? `${option.priceToman.toLocaleString("fa-IR")} تومان` : "ناموجود"}
              </label>
            );
          })}
        </fieldset>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <DishQuantity name={dish.name} quantity={quantity} available={selected.isAvailable} onChange={setQuantity} />
          <button type="button" disabled={!quantity && !current}
            onClick={() => { onSave(selected, quantity); onClose(); }}
            className="min-h-12 grow cursor-pointer rounded-full border-0 bg-venous-accent px-4 font-bold text-white [font-family:inherit] disabled:opacity-50">
            {quantity ? `${current ? "ذخیره" : "افزودن"} · ${(quantity * selected.priceToman).toLocaleString("fa-IR")} تومان` : "حذف از سبد"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
