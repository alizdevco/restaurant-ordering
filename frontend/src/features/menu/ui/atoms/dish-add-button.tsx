export function DishAddButton({ dishName }: { dishName: string }) {
  return (
    <button
      type="button"
      disabled
      aria-label={`افزودن ${dishName} به سبد خرید`}
      title="سبد خرید هنوز در دسترس نیست."
      className="inline-flex min-h-11 min-w-24 shrink-0 cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-solid border-venous-red/50 bg-venous-cream px-3 text-sm leading-tight font-bold whitespace-nowrap text-venous-red [font-family:inherit]"
    >
      افزودن
      <svg
        aria-hidden="true"
        className="size-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}
