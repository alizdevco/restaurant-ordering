import { OrderLinks } from "@/features/cart/ui/order-links";
import { HomeHeader } from "@/features/landing/ui/organisms/home-header";
import { HomeHero } from "@/features/landing/ui/organisms/home-hero";
import { LogoIntro } from "@/shared/ui/atoms/logo-intro";
import { RestaurantStory } from "@/features/landing/ui/organisms/restaurant-story";
import { RestaurantDetails } from "@/features/landing/ui/organisms/restaurant-details";
import styles from "./venous-home.module.css";
import { Suspense } from "react";
import MenuContainer from "@/features/menu/containers/menu-container";
import { MenuErrorBoundary } from "@/features/menu/ui/molecules/menu-error";
export default function Home() {
  return (
    <div className={styles.home} suppressHydrationWarning>
      {/* Decide before first paint. Client-side navigation skips this inline script. */}
      <script dangerouslySetInnerHTML={{ __html: `
        (() => {
          const home = document.currentScript.parentElement;
          try {
            const key = "venous:intro-seen";
            if (sessionStorage.getItem(key)) return;
            sessionStorage.setItem(key, "1");
          } catch {
            // Storage is blocked. Keep the page immediately usable.
            return;
          }
          if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          home.dataset.intro = "";
          setTimeout(() => delete home.dataset.intro, 1100);
        })();
      ` }} />
      <a
        className="sr-only z-50 bg-venous-cream px-4 py-3 font-bold text-venous-ink focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-3"
        href="#main-content"
      >
        رفتن به محتوای اصلی
      </a>
      <HomeHeader />
      <main id="main-content" tabIndex={-1}>
        <HomeHero />
        <Suspense fallback={null}>
          <OrderLinks />
        </Suspense>
        <MenuErrorBoundary>
          <Suspense
            fallback={
              <section id="menu">
                <p role="status">در حال دریافت منو…</p>
              </section>
            }
          >
            <MenuContainer />
          </Suspense>
        </MenuErrorBoundary>
        <RestaurantStory />
      </main>
      <RestaurantDetails />
      <LogoIntro />
    </div>
  );
}
