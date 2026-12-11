"use client";

import { useEffect, useRef, useState } from "react";

import styles from "./menu-category-nav.module.css";
type CategoryLink = { id: string; categoryId: string; name: string };
const categoryIcons = new Map([
  ["venous-category-29848", "serving-tray"],
  ["venous-category-29905", "kebab"],
  ["venous-category-29855", "koobideh"],
  ["venous-category-29850", "chicken-kebab"],
  ["venous-category-29854", "kateh"],
  ["venous-category-29849", "plate-and-cutlery"],
  ["venous-category-29851", "stew-pot"],
  ["venous-category-29856", "fish"],
  ["venous-category-29852", "tahchin"],
  ["venous-category-29857", "sandwich"],
  ["venous-category-29853", "liver-skewer"],
  ["venous-category-29858", "appetizers"],
  ["venous-category-29859", "side-dishes"],
  ["venous-category-31172", "tea-glass"],
  ["venous-category-31173", "pantry-jar"],
]);
export function MenuCategoryNav({ links }: { links: readonly CategoryLink[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState(links[0]?.id);
  useEffect(() => {
    const targets = links
      .map(({ id }) => document.getElementById(id))
      .filter((target) => target !== null);
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const first = targets[0];
    const menu = first.closest("#menu");
    let observer: IntersectionObserver | undefined;
    function observeCategories() {
      observer?.disconnect();
      const offset =
        Math.ceil(parseFloat(getComputedStyle(first).scrollMarginBlockStart)) +
        2;
      const remaining = Math.max(0, window.innerHeight - offset - 1);
      // Observe a narrow line just below both sticky bars.
      observer = new IntersectionObserver(
        (entries) => {
          const current = entries.find(
            (entry) => entry.target !== menu && entry.isIntersecting,
          );
          if (current) {
            setActiveId(current.target.id);
          } else if (first.getBoundingClientRect().top > offset) {
            setActiveId(first.id);
          }
        },
        { rootMargin: `-${offset}px 0px -${remaining}px 0px` },
      );
      for (const target of targets) observer.observe(target);
      if (menu) observer.observe(menu);
    }
    observeCategories();
    window.addEventListener("resize", observeCategories);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", observeCategories);
    };
  }, [links]);
  useEffect(() => {
    const rail = railRef.current;
    const current = rail?.querySelector('[aria-current="location"]');
    if (!rail || !current) return;
    const viewport = rail.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    const overflowLeft = item.left - viewport.left;
    const overflowRight = item.right - viewport.right;
    if (overflowLeft < 0) rail.scrollBy({ left: overflowLeft - 8 });
    if (overflowRight > 0) rail.scrollBy({ left: overflowRight + 8 });
  }, [activeId]);

  return (
    <nav
      aria-label="دسته‌های غذا"
      className="sticky top-(--venous-header-height) z-10 mx-auto box-border h-(--menu-category-bar-height) max-w-[90rem] px-venous-gutter"
    >
      <div
        ref={railRef}
        className={`${styles.rail} mx-auto box-border h-full overflow-x-auto overscroll-x-contain border-0 border-b border-solid border-venous-line/70 bg-venous-paper [scrollbar-width:thin] [scrollbar-color:var(--color-venous-line)_transparent]`}
      >
        <ul
          className="m-0 box-border flex h-full w-max min-w-full list-none items-stretch justify-between gap-5 p-1 sm:gap-6"
          role="list"
        >
          {links.map(({ id, categoryId, name }) => (
            <li key={id} className="h-full">
              <a
                href={`#${encodeURIComponent(id)}`}
                aria-current={id === activeId ? "location" : undefined}
                className="relative flex h-full min-h-11 min-w-13 flex-col items-center justify-center gap-1.5 px-0.5 pb-1 text-center text-sm whitespace-nowrap font-bold text-venous-muted no-underline hover:text-venous-red focus-visible:text-venous-red aria-[current=location]:text-venous-red motion-safe:transition-colors md:after:absolute md:after:bottom-0 md:after:left-1/2 md:after:h-0.5 md:after:w-6 md:after:-translate-x-1/2 md:aria-[current=location]:after:bg-venous-red"
              >
                <svg
                  aria-hidden="true"
                  focusable="false"
                  className="size-9 shrink-0"
                  viewBox="0 0 36 34"
                >
                  <use
                    href={`/venous/menu-category-icons.svg#${categoryIcons.get(categoryId) ?? "serving-tray"}`}
                  />
                </svg>
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
