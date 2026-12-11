import Link from "next/link";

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
  return (
    <header
      className={`${styles.header} fixed inset-x-0 top-0 z-20 bg-venous-cinema text-venous-paper`}
    >
      <nav
        aria-label="ناوبری اصلی"
        className="mx-auto flex h-(--venous-header-height) max-w-[90rem] items-center justify-between gap-2 px-venous-gutter lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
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
              aria-label={label}
              className="grid size-11 place-items-center rounded-full text-inherit no-underline hover:bg-current/10"
            >
              <NavigationIcon name={icon} />
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
