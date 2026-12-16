import { VenousMark } from "@/shared/ui/atoms/venous-mark";

import { StoryChapter } from "../molecules/story-chapter";

const chapters = [
  {
    label: "۱۳۷۹",
    title: "شروع در قائمشهر",
    text: "اولین کباب‌های ونوس را در قائمشهر پختیم. امروز در خیابان ساری، نبش یاس ۴۷، ما را از روی درِ نارنجی پیدا می‌کنید.",
    photos: [
      {
        src: "/venous/storefront.webp",
        alt: "سردر و ورودی نارنجی کباب ونوس در قائمشهر",
        position: "object-top",
      },
    ],
  },
  {
    label: "آشپزخانه",
    title: "از سیخ تا بشقاب",
    text: "اینجا در آشپزخانهٔ ونوس، یکی کوبیده را به سیخ می‌کشد و دیگری آخرین تکهٔ جوجه را کنار سبزیجات می‌چیند.",
    photos: [
      {
        src: "/venous/kitchen.png",
        alt: "آشپز ونوس کنار کودکی با لباس آشپزی و دو سیخ کوبیده",
        position: "object-[50%_55%]",
      },
      {
        src: "/venous/plating.png",
        alt: "چیدن مرغ گریل‌شده کنار ذرت و سبزیجات",
        position: "object-center",
      },
    ],
  },
  {
    label: "امروز",
    title: "یک سفره برای دورهمی",
    text: "بعضی‌ها اول سراغ جوجه می‌روند، بعضی‌ها کته و کوبیده را دوست دارند. برای همین غذاها را وسط می‌گذاریم تا هرکس از هرچه دوست دارد بچشد.",
    photos: [
      {
        src: "/venous/shared-table.png",
        alt: "دیس‌های کباب و جوجه با کتهٔ زعفرانی روی میز چوبی ونوس",
        position: "object-[50%_42%]",
      },
    ],
  },
];

export function RestaurantStory() {
  return (
    <section
      id="story"
      tabIndex={-1}
      aria-labelledby="story-title"
      className="group/story relative isolate border-0 border-t border-solid border-venous-line/60 bg-venous-surface px-venous-gutter py-10 focus:outline-none md:py-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden opacity-[0.055] xl:opacity-[0.075]"
      >
        <VenousMark coral className="absolute top-0 left-0 size-[clamp(10rem,30vw,34rem)] -translate-x-1/3 -translate-y-1/4" />
        <VenousMark coral className="absolute right-0 bottom-0 size-[clamp(10rem,30vw,34rem)] translate-x-1/3 translate-y-1/4 -scale-x-100" />
      </div>
      <header className="mb-8 text-center md:mb-10">
        <p className="mt-0 mb-2 flex items-center justify-center gap-2 text-sm font-bold text-venous-accent">
          <VenousMark coral className="size-6" />
          داستان ونوس
        </p>
        <h2
          id="story-title"
          className="mx-auto my-0 w-fit text-2xl leading-snug font-extrabold group-focus-visible/story:outline-2 group-focus-visible/story:outline-offset-4 group-focus-visible/story:outline-venous-accent md:text-3xl"
        >
          طعم یک خاطره
        </h2>
      </header>
      <ol className="mx-auto my-0 max-w-[61rem] list-none p-0" role="list">
        {chapters.map((chapter) => (
          <StoryChapter key={chapter.label} {...chapter} />
        ))}
      </ol>
    </section>
  );
}
