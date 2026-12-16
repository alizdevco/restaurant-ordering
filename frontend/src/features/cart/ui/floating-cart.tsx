"use client";

import Link from "next/link";
import { cartTotals } from "../mock-cart";
import { useCart } from "../use-cart";
import styles from "./floating-cart.module.css";

export function FloatingCart() {
  const items = useCart(state => state.items);
  const { quantity, subtotalToman } = cartTotals(items);
  if (!quantity) return null;

  return (
    <aside
      aria-label="خلاصهٔ سبد خرید"
      className={`${styles.bar} sticky bottom-0 z-10 border-0 border-t border-solid border-venous-line bg-venous-surface`}
    >
      <div className="mx-auto flex min-h-20 max-w-4xl items-center justify-between gap-3 px-venous-gutter max-[360px]:gap-2 max-[360px]:px-3">
        <div role="status" aria-atomic="true" className="min-w-0 py-2">
          <div className="text-sm text-venous-muted">{quantity.toLocaleString("fa-IR")} عدد در سبد</div>
          <div className="mt-1 text-base font-extrabold tabular-nums sm:text-lg">
            <bdi className="wrap-anywhere">{subtotalToman.toLocaleString("fa-IR")}</bdi>{" "}
            <span className="text-xs font-medium">تومان</span>
          </div>
        </div>
        <Link
          href="/cart"
          className="inline-flex min-h-12 shrink-0 items-center gap-2 max-[360px]:[&_svg]:hidden rounded-lg bg-venous-accent px-3 text-sm font-bold text-white no-underline hover:bg-venous-muted motion-safe:transition-colors sm:px-6 sm:text-base"
        >
          مشاهدهٔ سبد خرید
          <svg aria-hidden="true" className="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 10H3m6-6-6 6 6 6" />
          </svg>
        </Link>
      </div>
    </aside>
  );
}
