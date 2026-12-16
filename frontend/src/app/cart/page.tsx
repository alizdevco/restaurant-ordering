import { Suspense } from "react";
import Link from "next/link";
import { CartSummary } from "@/features/cart/ui/cart-summary";
import { getMenu } from "@/features/menu/services/menu.service";
import { VenousMark } from "@/shared/ui/atoms/venous-mark";
import styles from "./cart.module.css";

export const metadata = { title: "سبد خرید | کباب ونوس" };

export default function CartPage() {
  return (
    <main className={`${styles.checkout} flex min-h-svh flex-col`}>
      <header className="border-0 border-b border-solid border-venous-line bg-venous-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-venous-gutter py-2">
          <Link
            data-cart-menu-link=""
            href="/#menu"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-venous-muted no-underline"
          >
            <span aria-hidden="true" className="text-xl">
              →
            </span>{" "}
            بازگشت به منو
          </Link>
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 text-sm font-extrabold text-inherit no-underline"
          >
            <VenousMark coral className="size-7" /> کباب ونوس
          </Link>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-venous-gutter pb-12">
        <Suspense fallback={<p role="status">در حال بارگذاری سبد خرید…</p>}>
          <CartContent />
        </Suspense>
      </div>
    </main>
  );
}

async function CartContent() {
  const menu = await getMenu().catch(() => null);
  const dishes = menu?.categories.flatMap((category) => category.items) ?? [];
  const catalog = Object.fromEntries(
    dishes.flatMap((dish) =>
      dish.options.map((option) => [
        option.id,
        {
          imageUrl: dish.imageUrl,
          available: option.isAvailable,
        },
      ]),
    ),
  );
  const sides = dishes
    .filter(
      (dish) =>
        /^(دوغ|نوشابه|زیتون پرورده|ماست موسیر|سالاد شیرازی)/.test(dish.name) &&
        dish.options.some((option) => option.isAvailable),
    )
    .sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)))
    .slice(0, 2);

  return <CartSummary catalog={catalog} sides={sides} />;
}
