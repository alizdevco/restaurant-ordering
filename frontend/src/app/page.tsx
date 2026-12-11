import { HomeHeader } from "@/features/landing/ui/organisms/home-header";
import { HomeHero } from "@/features/landing/ui/organisms/home-hero";
import { LogoIntro } from "@/shared/ui/atoms/logo-intro";
import { RestaurantDetails } from "@/features/landing/ui/organisms/restaurant-details";
import styles from "./venous-home.module.css";
import { Suspense } from "react";
import MenuContainer from "@/features/menu/containers/menu-container";
import { MenuErrorBoundary } from "@/features/menu/ui/molecules/menu-error";
export default function Home() {
  return (
    <div className={styles.home}>
      <a
        className="sr-only z-50 bg-venous-cream px-4 py-3 font-bold text-venous-ink focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-3"
        href="#main-content"
      >
        رفتن به محتوای اصلی
      </a>
      <HomeHeader />
      <main id="main-content" tabIndex={-1}>
        <HomeHero />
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
        <RestaurantDetails />
      </main>
      <LogoIntro />
    </div>
  );
}
