import Image from "next/image";

import type { getMenuImage } from "@/shared/config/menu-image";

import styles from "./dish-photo.module.css";

type DishPhotoProps = {
  photo: NonNullable<ReturnType<typeof getMenuImage>>;
};

export function DishPhoto({ photo }: DishPhotoProps) {
  return (
    <div className={`${styles.stage} relative isolate grid h-48 place-items-center md:h-auto md:min-h-48 md:w-48 xl:w-56`}>
      <div className={`${styles.plate} relative h-48 w-full max-w-80 md:w-[112%]`}>
        <Image
          {...photo}
          fill
          alt=""
          sizes="(min-width: 80rem) 252px, (min-width: 48rem) 216px, 320px"
          className="object-contain"
        />
      </div>
    </div>
  );
}
