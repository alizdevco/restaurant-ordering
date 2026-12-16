import { DishPhoto } from "../atoms/dish-photo";

import { getMenuImage } from "@/shared/config/menu-image";

import type { MenuItem } from "../../schemas/menu.schema";
import { DishCartControl } from "./dish-cart-control";

const formatToman = new Intl.NumberFormat("fa-IR");

export function MenuDishCard(dish: MenuItem) {
  const { name, description, imageUrl, options } = dish;
  const photo = getMenuImage(imageUrl);

  return (
    <li
      className={`flex min-w-0 flex-col gap-3 overflow-hidden rounded-lg border border-solid border-venous-gold/40 bg-white md:grid md:items-stretch md:gap-0 ${photo ? "md:grid-cols-[auto_minmax(0,1fr)]" : "md:grid-cols-1"}`}
    >
      {photo && <DishPhoto photo={photo} />}
      <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 pb-4 first:pt-4 md:p-5">
        <div>
          <h4 className="m-0 text-lg leading-snug font-extrabold md:text-xl">
            {name}
          </h4>
          {description && (
            <p className="mt-2 mb-0 text-sm leading-[1.75] text-venous-muted">
              {description}
            </p>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-0 border-t border-solid border-venous-line/60 pt-3 md:justify-start md:gap-4 md:border-t-0 md:pt-0">
          <ul className="m-0 list-none space-y-0.5 p-0 md:min-w-28" role="list">
            {options.map((option) => (
              <li
                key={option.id}
                className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5"
              >
                {option.sizeName && (
                  <span className="text-sm">{option.sizeName}</span>
                )}
                <span className="whitespace-nowrap text-venous-accent">
                  <bdi className="font-bold tabular-nums">
                    {formatToman.format(option.priceToman)}
                  </bdi>{" "}
                  <span className="text-xs text-venous-muted">تومان</span>
                </span>
                {!option.isAvailable && (
                  <span className="text-xs font-semibold text-venous-muted">
                    ناموجود
                  </span>
                )}
              </li>
            ))}
          </ul>
          <DishCartControl dish={dish} />
        </div>
      </div>
    </li>
  );
}
