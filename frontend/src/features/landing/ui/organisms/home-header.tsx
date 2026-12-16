"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useCart, useCartStorage } from "@/features/cart/use-cart";
import { LoginDialog } from "@/features/auth/login-dialog";
import { useSession } from "@/features/auth/use-session";
import { cartTotals } from "@/features/cart/mock-cart";
import { NavigationIcon } from "../atoms/navigation-icon";
import { HomeBrand } from "../molecules/home-brand";
import { MobileNavigation } from "../molecules/mobile-navigation";

import styles from "./home-header.module.css";

const sectionLinks = [
  { href: "#menu", label: "منو" },
  { href: "#story", label: "داستان ونوس" },
  { href: "#visit", label: "نشانی و ساعت کاری" },
] as const;
const actionLinks = [
  { href: "/cart", label: "سبد خرید", icon: "cart" },
  { href: "/login", label: "ورود", icon: "account" },
] as const;

export function HomeHeader() {
  useCartStorage();
  const count = useCart(state => cartTotals(state.items).quantity);
  const memoryOnly = useCart(state => state.memoryOnly);
  const headerRef = useRef<HTMLElement>(null);
  const [floating, setFloating] = useState(false);
  const [login, setLogin] = useState(false);
  const { phone } = useSession();

  useEffect(() => {
    const header = headerRef.current;
    const hero = document.getElementById("home-hero");
    if (!header || !hero) return;

    let observer: IntersectionObserver;
    const resize = new ResizeObserver(() => {
      observer?.disconnect();
      // The menu anchor lands exactly at the header edge.
      const offset = Math.ceil(header.getBoundingClientRect().bottom) + 1;
      observer = new IntersectionObserver(
        ([entry]) => setFloating(!entry.isIntersecting),
        { rootMargin: `-${offset}px 0px 0px` },
      );
      observer.observe(hero);
    });
    resize.observe(header);
    return () => {
      resize.disconnect();
      observer?.disconnect();
    };
  }, []);

  return (
    <header
      ref={headerRef}
      data-floating={floating}
      className={`${styles.header} pointer-events-none fixed inset-x-0 top-0 z-20 py-(--venous-nav-gap) intro:motion-safe:animate-hero-fade`}
    >
      <nav
        aria-label="ناوبری اصلی"
        className="pointer-events-auto relative mx-auto flex box-border h-(--venous-nav-height) w-[92%] max-w-[90rem] items-center justify-between gap-2 border border-solid px-1 sm:px-4 lg:px-7 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
      >
        <MobileNavigation links={sectionLinks} />
        <div className="hidden items-center gap-6 lg:flex xl:gap-8">
          {sectionLinks.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center px-1 font-semibold whitespace-nowrap text-(--venous-nav-link) no-underline hover:text-(--venous-nav-link-hover) focus-visible:text-(--venous-nav-link-hover) motion-safe:transition-colors motion-safe:duration-200"
            >
              {label}
            </a>
          ))}
        </div>
        <div className="hidden lg:block">
          <HomeBrand />
        </div>
        <div className="flex shrink-0 items-center gap-1 justify-self-end lg:gap-2">
          {actionLinks.map(({ href, label, icon }) => (
            <Link
              key={href}
              href={href}
              onNavigate={icon === "account" ? event => { event.preventDefault(); setLogin(true); } : undefined}
              aria-label={icon === "account" ? (phone ? "حساب من" : label) : count ? `${label}، ${count.toLocaleString("fa-IR")} عدد` : label}
              className="relative grid size-11 place-items-center rounded-full text-inherit no-underline hover:bg-current/10"
            >
              <NavigationIcon name={icon} />
              {icon === "account" && phone && <span className="absolute top-1 end-1 size-2 rounded-full bg-venous-coral" />}
              {icon === "cart" && count > 0 && (
                <span className="absolute start-0 top-0 rounded-full bg-venous-accent px-1.5 text-xs leading-5 font-bold text-white">
                  {count.toLocaleString("fa-IR")}
                </span>
              )}
            </Link>
          ))}
        </div>
      </nav>
      {login && <LoginDialog onClose={() => setLogin(false)} />}
      {memoryOnly && (
        <p role="status" className="mx-auto w-fit bg-venous-paper px-3 text-sm text-venous-ink">
          سبد خرید فقط تا بازخوانی صفحه حفظ می‌شود.
        </p>
      )}
    </header>
  );
}
