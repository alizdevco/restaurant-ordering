import Image from "next/image";

export function RestaurantDetails() {
  return (
    <>
      <section id="story" aria-labelledby="story-title" tabIndex={-1}>
        <div className="mx-auto grid max-w-[90rem] items-center gap-8 px-venous-gutter py-14 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-16 md:py-24 lg:gap-24">
          <div className="relative aspect-[4/3] overflow-hidden bg-venous-line">
            <Image
              src="/venous/storefront.webp"
              alt="ورودی نارنجی رستوران ونوس در قائمشهر"
              fill
              sizes="(min-width: 90rem) 690px, (min-width: 48rem) 48vw, 90vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="mt-0 mb-3 text-sm font-bold text-venous-red md:text-base">
              از سال ۱۳۷۹ در قائمشهر
            </p>
            <h2
              id="story-title"
              className="m-0 text-4xl leading-tight font-black md:text-5xl lg:text-6xl"
            >
              طعم یک خاطره
            </h2>
            <p className="mt-5 mb-0 max-w-[29rem] text-base leading-[1.9] text-venous-muted md:text-lg">
              ونوس کارش را در قائمشهر با پخت انواع کباب شروع کرد. هنوز هم کباب
              و کتهٔ زعفرانی را کنار هم به سفره می‌آوریم، برای ناهارهای خانوادگی
              و دورهمی‌های دوستانه.
            </p>
          </div>
        </div>
      </section>
      <section
        id="visit"
        aria-labelledby="visit-title"
        tabIndex={-1}
        className="bg-venous-deep-red text-venous-paper"
      >
        <div className="mx-auto max-w-[90rem] px-venous-gutter py-12 md:py-20">
          <h2 id="visit-title" className="m-0 text-3xl leading-tight font-black md:text-5xl">
            نشانی و ساعت کاری
          </h2>
          <dl className="mt-7 mb-0 grid gap-y-6 border-0 border-t border-solid border-venous-paper/35 pt-6 leading-relaxed md:mt-10 md:grid-cols-[1fr_0.7fr_1.2fr] md:gap-x-8 md:pt-8">
            <div>
              <dt className="mb-1 text-sm font-bold text-venous-cream">نشانی</dt>
              <dd className="m-0">قائمشهر، خیابان ساری، نبش یاس ۴۷</dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-venous-cream">تماس</dt>
              <dd className="m-0">
                <a
                  className="inline-flex min-h-11 items-center text-inherit underline underline-offset-4 hover:text-venous-cream"
                  href="tel:+981142040004"
                >
                  <bdi dir="ltr">۰۱۱ ۴۲۰۴ ۰۰۰۴</bdi>
                </a>
              </dd>
            </div>
            <div>
              <dt className="mb-1 text-sm font-bold text-venous-cream">ساعت کاری</dt>
              <dd className="m-0">
                <span className="block">شنبه تا پنج‌شنبه، ۰۸:۰۰ تا ۰۰:۳۰</span>
                <span className="block">جمعه، ۱۰:۰۰ تا ۰۰:۳۰</span>
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
