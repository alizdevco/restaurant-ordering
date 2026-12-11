import Image from "next/image";

import styles from "./home-hero.module.css";

export function HomeHero() {
  return (
    <section
      aria-labelledby="home-title"
      className={`${styles.hero} bg-venous-cinema text-venous-paper`}
    >
      <div className={`${styles.scene} relative isolate`}>
        <div className={`${styles.frame} absolute inset-0 -z-10 overflow-hidden`}>
          <Image
            src="/venous/table.webp"
            alt=""
            fill
            preload
            sizes="(min-width: 48rem) 100vw, max(100vw, 560px)"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/55" aria-hidden="true" />
        </div>

        <div className={`${styles.opening} absolute inset-0 place-items-center px-venous-gutter text-center`} aria-hidden="true">
          <p className="m-0 text-[clamp(2rem,4.8vw,4.5rem)] leading-tight font-bold">
            طعم یک خاطره
          </p>
        </div>

        <div className={`${styles.identity} pointer-events-none absolute inset-0 grid place-items-center px-venous-gutter text-center`}>
          <div>
            <h1 id="home-title" className="m-0 text-[clamp(2.5rem,5.6vw,5rem)] leading-tight font-extrabold">
              کباب ونوس
            </h1>
            <p className="mt-2 mb-0 text-base leading-relaxed md:mt-3 md:text-xl">
              کباب و کتهٔ زعفرانی در قائمشهر
            </p>
          </div>
        </div>

        <a
          href="#menu"
          className={`${styles.action} absolute bottom-7 left-1/2 inline-flex min-h-11 -translate-x-1/2 items-center gap-3 px-4 font-bold whitespace-nowrap text-inherit no-underline underline-offset-6 hover:underline focus-visible:underline md:bottom-9`}
        >
          مشاهدهٔ منو
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}
