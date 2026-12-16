import localFont from "next/font/local";

import { VenousMark } from "@/shared/ui/atoms/venous-mark";

const nastaliq = localFont({
  src: "../../../../app/fonts/noto-nastaliq-urdu-regular.ttf",
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export function MenuHeader() {
  return (
    <div className="mx-auto box-border grid min-h-27 max-w-[90rem] place-items-center px-venous-gutter py-2 md:min-h-33">
      <h2 id="menu-title" className="sr-only">
        منوی ونوس
      </h2>
      <div
        aria-hidden="true"
        className="relative grid h-24 w-52 place-items-center text-venous-ink md:h-28 md:w-62"
      >
        <svg
          viewBox="0 0 248 112"
          className="pointer-events-none absolute inset-0 size-full text-venous-coral"
          fill="none"
        >
          <path
            d="M29 70C17 58 26 39 52 28C86 13 145 12 188 23C214 29 228 40 226 53C223 74 178 94 124 98C82 101 46 92 32 79"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity=".8"
          />
          <path
            d="M44 76C63 88 95 92 124 90C161 88 197 76 212 63"
            stroke="currentColor"
            strokeWidth=".8"
            strokeLinecap="round"
            opacity=".45"
          />
        </svg>
        <span
          className={`${nastaliq.className} relative text-[clamp(3.2rem,4.25vw,4rem)] leading-none [transform:translate(-.025em,-.24em)]`}
        >
          ونوس
        </span>
        <span className="absolute top-[4%] right-[14%] grid size-8 place-items-center rounded-full bg-venous-surface md:size-10">
          <VenousMark className="size-6 object-contain md:size-8" />
        </span>
      </div>
    </div>
  );
}
