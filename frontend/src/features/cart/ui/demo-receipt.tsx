import Link from "next/link";
import { useEffect, useRef } from "react";
import { VenousMark } from "@/shared/ui/atoms/venous-mark";
import { useRouter } from "next/navigation";
import type { DemoOrder } from "../demo-orders";

export function DemoReceipt({ order, close }: { order: DemoOrder; close: () => void }) {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <section data-order-receipt="" aria-labelledby="receipt-heading" className="grid flex-1 place-items-center pt-10 pb-[calc(6rem+env(safe-area-inset-bottom))] text-center">
      <div className="w-full max-w-sm">
        
          <div aria-hidden="true" className="relative mx-auto mb-6 size-32">
            <svg viewBox="0 0 128 128" className="size-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="62" cy="111" rx="43" ry="5" fill="var(--color-venous-cream)" />
              <path d="M66 41V28a13 13 0 0 1 26 0v15" stroke="var(--color-venous-gold)" strokeWidth="2" />
              <path d="m31 38 51 3 19 14 6 46-18 7H23Z" fill="var(--color-venous-cream)" stroke="var(--color-venous-muted)" strokeWidth="2" />
              <path d="m82 41 19 14 6 46-18 7z" fill="var(--color-venous-line)" stroke="var(--color-venous-muted)" strokeWidth="2" />
              <path d="M43 46V30a13 13 0 0 1 26 0v16" stroke="var(--color-venous-muted)" strokeWidth="2.5" />
              <circle cx="102" cy="39" r="13" fill="var(--color-venous-accent)" />
              <path d="m96 39 4 4 7-8" stroke="white" strokeWidth="2" />
            </svg>
            <VenousMark coral className="absolute start-[43%] top-[43%] size-9" />
          </div>

        <h1 ref={heading} id="receipt-heading" tabIndex={-1} className="m-0 text-[1.65rem] font-extrabold outline-none! sm:text-3xl">
          سفارشت ثبت شد
        </h1>
        <p className="mt-3 mb-0 text-venous-muted">ممنون که ونوس رو انتخاب کردی. نوش جان!</p>
        <p className="mt-4 mb-0 text-sm text-venous-muted">
          شمارهٔ سفارش <bdi className="ms-1 font-bold tabular-nums">{order.number.toLocaleString("fa-IR", { useGrouping: false })}</bdi>
        </p>

      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 border-0 border-t border-solid border-venous-line bg-venous-surface px-venous-gutter pt-3 pb-[calc(.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
          <button type="button" className="min-h-12 rounded-lg border-0 bg-venous-accent px-2 font-bold text-white hover:bg-venous-muted" onClick={() => router.replace("/cart?track=" + order.number)}>
            پیگیری سفارش
          </button>
          <Link href="/#menu" className="grid min-h-12 place-items-center rounded-lg border border-solid border-venous-line px-2 font-bold text-venous-muted no-underline hover:bg-venous-cream" onClick={close}>
            بازگشت به منو
          </Link>
        </div>
      </div>
    </section>
  );
}
