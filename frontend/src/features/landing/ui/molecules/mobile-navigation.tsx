"use client";

import { useEffect, useRef, useState } from "react";

import { NavigationIcon } from "../atoms/navigation-icon";
import { HomeBrand } from "./home-brand";

import styles from "./mobile-navigation.module.css";

type SectionLink = { href: string; label: string };

export function MobileNavigation({ links }: { links: readonly SectionLink[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Keep this breakpoint aligned with the desktop nav's lg variant.
    const desktop = window.matchMedia("(min-width: 64rem)");
    function closeOnDesktop() {
      if (desktop.matches) setIsOpen(false);
    }

    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !toggle.current?.closest("nav")?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [isOpen]);

  return (
    <div
      className="flex items-center gap-1 lg:hidden"
      data-mobile-nav-open={isOpen}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (!isOpen || event.key !== "Escape") return;
        event.preventDefault();
        toggle.current?.focus();
        setIsOpen(false);
      }}
    >
      <button
        ref={toggle}
        type="button"
        aria-label={isOpen ? "بستن منو" : "باز کردن منو"}
        aria-expanded={isOpen}
        aria-controls="venous-mobile-navigation"
        onClick={() => {
          toggle.current?.focus();
          setIsOpen(!isOpen);
        }}
        className="grid size-11 shrink-0 cursor-pointer place-items-center border-0 bg-transparent p-0 text-inherit focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span aria-hidden="true" className={styles.toggleIcon}>
          <span />
          <span />
          <span />
        </span>
      </button>
      <HomeBrand onClick={() => setIsOpen(false)} />
      <div
        id="venous-mobile-navigation"
        hidden={!isOpen}
        inert={!isOpen}
        className={`${styles.panel} absolute -inset-x-px top-full box-border max-h-[calc(100dvh-var(--venous-header-height))] overflow-y-auto overscroll-contain rounded-b-2xl border border-t-0 border-solid border-venous-ink/10 bg-venous-nav px-4 pb-2 text-venous-ink sm:px-7`}
      >
        <ul className="m-0 list-none border-0 border-t border-solid border-venous-line p-0">
          {links.map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                onClick={() => setIsOpen(false)}
                className="flex min-h-13 items-center justify-between px-1 text-base font-semibold text-inherit no-underline hover:text-venous-accent focus-visible:text-venous-accent motion-safe:transition-colors motion-safe:duration-200"
              >
                {label}
                <NavigationIcon name="arrow" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
