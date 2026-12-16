import { restaurantAddress } from "@/shared/config/restaurant";
import { FooterEmblem } from "../molecules/footer-emblem";

const directionsUrl =
  "https://www.google.com/maps/dir/?api=1&destination=" +
  encodeURIComponent("کباب ونوس، خیابان ساری، قائمشهر");

const headingStyle =
  "font-bold text-venous-gold group-focus-visible/visit:underline group-focus-visible/visit:underline-offset-4";

const linkStyle =
  "inline-flex min-h-11 flex-col items-center justify-center gap-1 text-[0.8125rem] sm:flex-row font-medium text-venous-paper no-underline underline-offset-4 hover:underline sm:gap-2 sm:text-sm";

export function RestaurantDetails() {
  return (
    <footer className="bg-venous-ink text-center text-venous-paper">
      <section
        id="visit"
        aria-labelledby="visit-title"
        tabIndex={-1}
        className="group/visit focus:outline-none"
      >
        <h2 id="visit-title" className="sr-only">
          نشانی و ساعت کاری
        </h2>
        <dl className="m-0 flex flex-col items-center justify-center gap-4 border-0 border-b border-solid border-venous-gold/25 bg-white/[0.035] px-venous-gutter py-6 text-sm leading-7 md:flex-row md:gap-12 md:py-7 md:text-start lg:gap-20 lg:text-base">
          <div>
            <dt className={headingStyle}>نشانی</dt>
            <dd className="m-0">{restaurantAddress}</dd>
          </div>
          <div>
            <dt className={headingStyle}>ساعت کاری</dt>
            <dd className="m-0 flex flex-col gap-x-5 sm:flex-row">
              <span>شنبه تا پنج‌شنبه، ۰۸:۰۰ تا ۰۰:۳۰</span>
              <span>جمعه، ۱۰:۰۰ تا ۰۰:۳۰</span>
            </dd>
          </div>
        </dl>
        <div className="px-venous-gutter py-8 md:pt-10">
          <FooterEmblem />
          <p className="mt-4 mb-0 text-lg font-bold md:text-xl">
            خلق یک مزه، طعم یک خاطره
          </p>
          <div className="mx-auto mt-5 grid max-w-sm grid-cols-3 items-center sm:flex sm:max-w-none sm:justify-center sm:gap-x-10">
            <a className={linkStyle} href="tel:+981142040004">
              <svg
                aria-hidden="true"
                className="size-5 text-venous-coral"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              >
                <path d="M4 3h4l2 5-3 3q2 4 6 6l3-3 5 2v4q0 2-3 1C10 20 4 14 3 6Q2.5 3 4 3Z" />
              </svg>
              <span className="sr-only">تماس با کباب ونوس</span>
              <bdi dir="ltr">۰۱۱ ۴۲۰۴ ۰۰۰۴</bdi>
            </a>
            <a className={linkStyle} href={directionsUrl}>
              <svg
                aria-hidden="true"
                className="size-5 text-venous-coral"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.8" />
              </svg>
              مسیریابی
            </a>
            <a
              className={linkStyle}
              href="https://www.instagram.com/kababvenous/"
            >
              <svg
                aria-hidden="true"
                className="size-5 text-venous-coral"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle
                  cx="17.5"
                  cy="6.5"
                  r="1"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
              اینستاگرام
            </a>
          </div>
        </div>
      </section>
    </footer>
  );
}
