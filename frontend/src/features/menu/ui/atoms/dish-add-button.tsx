type Props = {
  compact?: boolean;
  dishName: string;
  count: number;
  disabled: boolean;
  onClick: () => void;
};

export function DishAddButton({ dishName, count, disabled, onClick, compact }: Props) {
  if (compact && !count && !disabled) {
    return (
      <button type="button" onClick={onClick} aria-label={`افزودن ${dishName} به سبد خرید`}
        className="grid size-11 shrink-0 place-items-center border-0 bg-transparent text-venous-muted hover:text-venous-accent">
        <svg aria-hidden="true" className="size-8 rounded-lg border border-solid border-venous-line p-1.5" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
    );
  }
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={count ? `ویرایش ${dishName} در سبد خرید` : `افزودن ${dishName} به سبد خرید`}
      className="inline-flex min-h-11 min-w-29 cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-venous-coral/10 px-4 text-sm font-semibold text-venous-accent [font-family:inherit] hover:bg-venous-coral/15 disabled:cursor-not-allowed disabled:bg-venous-line disabled:text-venous-muted motion-safe:transition-colors"
    >
      {disabled ? "ناموجود" : count ? `ویرایش (${count.toLocaleString("fa-IR")})` : "افزودن ＋"}
    </button>
  );
}
