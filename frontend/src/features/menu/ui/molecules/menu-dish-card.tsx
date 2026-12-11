import Image from "next/image";

import { getMenuImage } from "@/shared/config/menu-image";

import type { MenuItem } from "../../schemas/menu.schema";
import { DishAddButton } from "../atoms/dish-add-button";

const formatToman = new Intl.NumberFormat("fa-IR");

export function MenuDishCard({
  name,
  description,
  imageUrl,
  options,
}: MenuItem) {
  const photo = getMenuImage(imageUrl);

  return (
    <li
      className={`flex min-w-0 flex-col gap-4 border border-solid border-venous-line bg-venous-paper p-4 md:grid md:items-stretch md:gap-x-5 md:p-5 ${photo ? "md:grid-cols-[auto_minmax(0,1fr)]" : "md:grid-cols-1"}`}
    >
      {photo && (
        <div className="relative h-40 w-full shrink-0 overflow-hidden bg-venous-cream md:h-36 md:w-36 xl:h-40 xl:w-40">
          <Image
            {...photo}
            fill
            alt=""
            sizes="(min-width: 80rem) 160px, (min-width: 48rem) 144px, 85vw"
            className="object-cover mix-blend-multiply"
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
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
                <span className="whitespace-nowrap text-venous-red">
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
          <DishAddButton dishName={name} />
        </div>
      </div>
    </li>
  );
}
