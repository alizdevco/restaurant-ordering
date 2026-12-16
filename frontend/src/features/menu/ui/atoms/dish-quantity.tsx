import { maxQuantity } from "@/features/cart/mock-cart";

type QuantityProps = {
  name: string;
  quantity: number;
  available: boolean;
  removeLast?: boolean;
  onChange: (quantity: number) => void;
};

const button = "size-11 cursor-pointer rounded-lg border-0 bg-transparent text-xl text-venous-accent hover:bg-venous-coral/10 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:active:scale-95";

export function DishQuantity({ name, quantity, available, onChange, removeLast }: QuantityProps) {
  const removing = removeLast && quantity === 1;
  return (
    <div className={removeLast ? "inline-flex items-center rounded-lg border border-solid border-venous-line [&_button]:text-venous-muted" : "inline-flex items-center rounded-lg bg-venous-coral/10"}>
      <button type="button" className={button} aria-label={`افزایش تعداد ${name}`}
        disabled={!available || quantity >= maxQuantity} onClick={() => onChange(quantity + 1)}>
        +
      </button>
      <output className="min-w-6 text-center font-bold tabular-nums" aria-label={`تعداد ${name}`}>
        {quantity.toLocaleString("fa-IR")}
      </output>
      <button type="button" className={button} aria-label={removing ? `حذف ${name}` : `کاهش تعداد ${name}`}
        disabled={quantity === 0} onClick={() => onChange(quantity - 1)}>
        {removing ? (
          <svg aria-hidden="true" className="align-middle" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7" />
          </svg>
        ) : "−"}
      </button>
    </div>
  );
}
