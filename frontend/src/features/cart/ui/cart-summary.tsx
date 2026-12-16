"use client";

import Link from "next/link";
import { demoAddress } from "@/features/auth/demo-auth";
import { LoginDialog } from "@/features/auth/login-dialog";
import { saveDemoAddress, useSession } from "@/features/auth/use-session";
import { useState, type FormEvent } from "react";
import { initialDetails, orderTotal, price, stages } from "../checkout";
import { cartTotals } from "../mock-cart";
import { useCart, useCartStorage } from "../use-cart";
import { CartItems, type CartMenu } from "./cart-items";
import { useSearchParams } from "next/navigation";
import { useDemoOrders, saveOrder, type DemoOrder } from "../demo-orders";
import { Tracking } from "./tracking";
import { DemoReceipt } from "./demo-receipt";
import { OrderNote } from "./order-note";
import { OrderDetails, choice } from "./order-details";

const action = "inline-flex min-h-12 items-center justify-center rounded-lg border-0 bg-venous-accent px-4 font-bold text-white no-underline hover:bg-venous-muted disabled:opacity-50";
const row = "flex flex-wrap items-center justify-between gap-2";

export function CartSummary(menu: CartMenu) {
  useCartStorage();
  const { items, ready, clear } = useCart();
  const [step, setStep] = useState(0);
  const [login, setLogin] = useState(false);
  const { phone, profile } = useSession();
  const [details, setDetails] = useState(initialDetails);
  const [online, setOnline] = useState(true);
  const [receipt, setReceipt] = useState<DemoOrder | null>(null);
  const { quantity, subtotalToman } = cartTotals(items);
  const { fee, total } = orderTotal(subtotalToman, details.method);
  const blocked = items.some(item => menu.catalog[item.optionId]?.available === false);
  const current = quantity && phone && phone === details.phone ? step : 0;
  const reviewing = current === 1;
  const label = current === 0 ? "ادامه خرید" : online ? "پرداخت و ثبت سفارش" : "ثبت سفارش";

  function go(index: number) {
    setStep(index);
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("checkout-heading")?.focus({ preventScroll: true });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quantity || blocked) return;
    if (!phone || !profile) return setLogin(true);
    if (current === 0) {
      setDetails(previous => ({ ...previous, phone, address: previous.phone === phone ? previous.address : null }));
      return go(1);
    }

    let address = null;
    if (details.method === "courier") {
      const result = demoAddress.safeParse(details.address ?? profile.address);
      if (!result.success) return;
      address = result.data;
      saveDemoAddress(address);
    }
    const number = 100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000;
    const order = { imageUrl: menu.catalog[items[0].optionId]?.imageUrl ?? null, number, method: details.method, address, online, items, created: Date.now(), note: details.note };
    saveOrder(phone, order);
    setReceipt(order);
    setDetails(initialDetails);
    clear();
    go(0);
  }

  const track = useSearchParams().get("track");
  const { orders, loaded } = useDemoOrders();
  if (track) {
    const order = orders.find(item => String(item.number) === track);
    if (!loaded || !ready) return <p>در حال دریافت سفارش…</p>;
    return order ? <Tracking key={track} order={order} phone={phone} /> : <p>سفارش پیدا نشد.</p>;
  }

  const confirmed = orders.find(item => item.number === receipt?.number);
  if (confirmed && !confirmed.cancelled && !quantity) {
    return <DemoReceipt order={confirmed} close={() => setReceipt(null)} />;
  }

  if (!ready) {
    return (
      <section className="py-12 text-center">
        <h1 id="checkout-heading" tabIndex={-1} className="mt-0 mb-4 text-2xl font-extrabold outline-none!">{stages[0]}</h1>
        <p role="status">در حال بررسی سبد…</p>
      </section>
    );
  }

  if (!quantity) {
    return (
      <section aria-labelledby="checkout-heading" className="grid flex-1 place-items-center py-[clamp(1rem,5svh,2.5rem)] text-center">
        <div className="flex flex-col items-center">
          <svg
            aria-hidden="true"
            focusable="false"
            className="mb-4 h-auto w-[clamp(6rem,min(32vw,21svh),10rem)]"
            width="160"
            height="128"
            viewBox="0 0 160 128"
            fill="none"
          >
            <path d="M74 43V31a17 17 0 0 1 34 0v15" stroke="var(--color-venous-gold)" strokeWidth="2.5" />
            <path d="m35 43 23-5 65 6 14 11-27-1Z" fill="var(--color-venous-gold)" />
            <path d="m111 44 26 11 8 61-25 5Z" fill="var(--color-venous-line)" />
            <path d="m35 43 76 1 9 77H26Z" fill="var(--color-venous-cream)" />
            <g stroke="var(--color-venous-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m111 44 26 11 8 61-25 5H26l9-78 76 1 9 77" />
              <path d="m128 59 7 50 10 7" stroke="var(--color-venous-gold)" />
              <path d="M53 51V32a17 17 0 0 1 34 0v19" strokeWidth="2.5" />
            </g>
            <g transform="rotate(-42 73 84)" stroke="var(--color-venous-accent)" strokeWidth="2" strokeLinecap="round">
              <path d="M51 84h43" />
              <rect x="59" y="79" width="9" height="10" rx="2" fill="var(--color-venous-paper)" />
              <rect x="68" y="79" width="9" height="10" rx="2" fill="var(--color-venous-paper)" />
              <rect x="77" y="79" width="9" height="10" rx="2" fill="var(--color-venous-paper)" />
            </g>
          </svg>
          <div role="status">
            <h1 id="checkout-heading" tabIndex={-1} className="m-0 text-[clamp(1.375rem,4vw,2rem)] leading-snug font-extrabold text-balance outline-none!">
              سبد خرید شما خالی است.
            </h1>
          </div>
          <Link className={action + " mt-5 min-w-36 active:bg-venous-ink"} href="/#menu" onClick={() => setStep(0)}>
            مشاهدهٔ منو
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
    {login && <LoginDialog checkout onClose={() => setLogin(false)}
      onVerified={verified => {
        setDetails(previous => ({ ...previous, phone: verified, address: previous.phone === verified ? previous.address : null }));
        go(1);
      }} />}
    <form onSubmit={submit}>

      <div className={`grid items-start pt-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16 lg:pb-0 ${reviewing ? "gap-5 pb-[calc(8rem+env(safe-area-inset-bottom))]" : "gap-8 pb-24"}`}>
        <section className="min-w-0">
          <div className={row + " mb-3"}>
            <h1 id="checkout-heading" tabIndex={-1} className="m-0 text-xl font-extrabold outline-none! sm:text-2xl">{stages[current]}</h1>
            {current === 0 ? (
              <button type="button" aria-label="پاک کردن سبد خرید" className="grid size-11 place-items-center border-0 bg-transparent text-venous-muted hover:text-venous-accent"
                onClick={() => {
                  if (window.confirm("همهٔ اقلام سبد خرید حذف شوند؟")) {
                    clear();
                    setDetails(initialDetails);
                  }
                }}>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7" />
                </svg>
              </button>
            ) : (
              <button type="button" className="min-h-11 border-0 bg-transparent text-sm! text-venous-muted underline underline-offset-4" onClick={() => go(0)}>بازگشت به سبد</button>
            )}
          </div>
          {current === 0 ? (
            <>
              <CartItems {...menu} />
              <OrderNote key={phone || "guest"} note={details.note} save={note => setDetails({ ...details, note })} />
            </>
          ) : (
            <>
              <OrderDetails details={details} change={setDetails} savedAddress={profile?.address} saveAddress={saveDemoAddress} />
              <fieldset className="m-0 min-w-0 border-0 p-0">
                <legend className="mb-2 p-0 font-extrabold">روش پرداخت</legend>
                <div className="grid gap-2">
                  <label className={choice}><input type="radio" name="payment" checked={!online} onChange={() => setOnline(false)} />پرداخت هنگام دریافت</label>
                  <label className={choice}><input type="radio" name="payment" checked={online} onChange={() => setOnline(true)} />پرداخت آنلاین</label>
                </div>
              </fieldset>
            </>
          )}
        </section>
        <aside aria-labelledby="order-summary-title" className={`${reviewing ? "min-w-0" : "contents"} lg:sticky lg:top-6 lg:block lg:space-y-4 lg:rounded-xl lg:border lg:border-solid lg:border-venous-line lg:bg-white lg:p-6`}>
          <h2 id="order-summary-title" className={`m-0 text-base lg:text-xl ${reviewing ? "mb-2" : "hidden lg:block"}`}>خلاصه سفارش</h2>
          <div className={reviewing ? "rounded-lg border border-solid border-venous-line bg-white px-3 text-sm lg:border-0 lg:p-0" : "hidden lg:block"}>
            <dl className="m-0 grid gap-2 py-3 lg:p-0">
              <div className={row}>
                <dt>{reviewing ? "جمع اقلام" : `جمع اقلام (${quantity.toLocaleString("fa-IR")})`}</dt>
                <dd className="m-0 whitespace-nowrap tabular-nums">{price(subtotalToman)}</dd>
              </div>
              <div className={row + " text-venous-muted"}>
                <dt>هزینه ارسال</dt>
                <dd className="m-0 whitespace-nowrap tabular-nums">{reviewing ? price(fee) : "در مرحله بعد"}</dd>
              </div>
            </dl>
            {reviewing && (
              <details className="border-0 border-t border-solid border-venous-line">
                <summary className="min-h-11 cursor-pointer py-3 font-bold max-lg:scroll-mb-32">جزئیات سفارش</summary>
                <div className={row + " pb-2 text-venous-muted"}><span>شماره موبایل</span><bdi dir="ltr">{details.phone}</bdi></div>
                {details.note && <p className="my-1 wrap-anywhere">{details.note}</p>}
                {items.map(item => (
                  <div className={row + " py-2"} key={item.optionId}>
                    <span className="wrap-anywhere">{item.quantity.toLocaleString("fa-IR")} × {item.name} {item.sizeName}</span>
                    <span className="whitespace-nowrap tabular-nums">{price(item.quantity * item.priceToman)}</span>
                  </div>
                ))}
              </details>
            )}
          </div>
          {blocked && <p role="alert" className="text-venous-accent">برای ادامه، غذای ناموجود را از سبد حذف کنید.</p>}
          <div className={`fixed inset-x-0 bottom-0 z-10 gap-2 border-0 border-t border-solid border-venous-line bg-white px-venous-gutter pt-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] lg:static lg:block lg:px-0 lg:pt-5 lg:pb-0 ${reviewing ? "grid" : "flex flex-wrap items-center justify-between"}`}>
            <div aria-live="polite" className={reviewing ? row + " lg:mb-4" : "lg:mb-5 lg:flex lg:items-center lg:justify-between"}>
              <span className="block text-xs text-venous-muted lg:text-base">{current === 0 ? "جمع سفارش" : "مبلغ قابل پرداخت"}</span>
              <strong className="whitespace-nowrap text-sm tabular-nums sm:text-lg">{price(reviewing ? total : subtotalToman)}</strong>
            </div>
            <button className={action + (reviewing ? " w-full" : " gap-2 text-sm! max-sm:px-3 lg:w-full")} disabled={blocked} type="submit">
              {label}
              {current === 0 && (
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
                  <path d="M20 12H5m6-6-6 6 6 6" />
                </svg>
              )}
            </button>
          </div>
        </aside>
      </div>
    </form>
    </>
  );
}
