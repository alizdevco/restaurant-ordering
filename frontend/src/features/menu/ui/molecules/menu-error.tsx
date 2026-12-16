"use client";

import { catchError, type ErrorInfo } from "next/error";
function MenuError(_props: object, { retry }: ErrorInfo) {
  return (
    <section
      id="menu"
      aria-labelledby="menu-title"
      tabIndex={-1}
      className="border-0 border-y border-solid border-venous-line bg-venous-surface"
    >
      <div className="mx-auto flex max-w-[40rem] flex-col items-center px-venous-gutter py-12 text-center md:py-16">
        <h2
          id="menu-title"
          className="m-0 text-4xl leading-tight font-black md:text-6xl"
        >
          منوی ونوس
        </h2>
        <div className="mt-10 grid size-16 place-items-center rounded-full bg-venous-cream text-venous-accent">
          <svg
            aria-hidden="true"
            className="size-8"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7.5M10.5 7.5h3M5 20h14" />
          </svg>
        </div>
        <div role="alert">
          <p className="mt-5 mb-0 text-xl font-extrabold text-venous-ink md:text-2xl">
            منو فعلاً در دسترس نیست
          </p>
          <p className="mt-2 mb-0 text-sm leading-7 text-venous-muted md:text-base">
            چند لحظه‌ی دیگر دوباره امتحان کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={retry}
          className="mt-6 inline-flex min-h-11 cursor-pointer items-center justify-center border-0 bg-venous-accent px-8 py-2.5 text-sm font-bold text-venous-paper [font-family:inherit] hover:bg-venous-muted focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-venous-accent motion-safe:transition-colors"
        >
          تلاش دوباره
        </button>
      </div>
    </section>
  );
}

export const MenuErrorBoundary = catchError(MenuError);
