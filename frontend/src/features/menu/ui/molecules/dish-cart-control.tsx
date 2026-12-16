"use client";

import { useState } from "react";

import { useCart } from "@/features/cart/use-cart";
import type { MenuItem } from "../../schemas/menu.schema";
import { DishAddButton } from "../atoms/dish-add-button";
import { DishQuantity } from "../atoms/dish-quantity";
import { DishOptions } from "./dish-options";

export function DishCartControl({ dish, compact }: { dish: MenuItem; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { options, name } = dish;
  const count = useCart(state => options.reduce((sum, option) =>
    sum + (state.items.find(line => line.optionId === option.id)?.quantity ?? 0), 0));
  const update = useCart(state => state.update);
  const first = options[0];

  function setQuantity(option: MenuItem["options"][number], quantity: number) {
    update({ ...option, optionId: option.id, name }, quantity);
  }

  if (options.length === 1 && count) {
    return <DishQuantity name={name} quantity={count} available={first.isAvailable}
      onChange={quantity => setQuantity(first, quantity)} />;
  }

  return (
    <>
      <DishAddButton
        compact={compact}
        dishName={name}
        count={count}
        disabled={!count && !options.some(option => option.isAvailable)}
        onClick={() => options.length === 1 ? setQuantity(first, 1) : setOpen(true)}
      />
      {open && <DishOptions dish={dish} onSave={setQuantity} onClose={() => setOpen(false)} />}
    </>
  );
}
