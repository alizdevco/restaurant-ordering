import { VenousMark } from "@/shared/ui/atoms/venous-mark";

export function HomeBrand({ onClick }: { onClick?: () => void }) {
  return (
    <a
      href="#main-content"
      onClick={onClick}
      aria-label="کباب ونوس، ابتدای صفحه"
      className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-(--venous-nav-link) no-underline hover:text-(--venous-nav-link-hover) focus-visible:text-(--venous-nav-link-hover) motion-safe:transition-colors motion-safe:duration-200"
    >
      <VenousMark className="size-8 [filter:var(--venous-nav-mark-filter)] lg:size-10" />
      <span aria-hidden="true" className="text-sm font-extrabold lg:text-lg">
        کباب ونوس
      </span>
    </a>
  );
}
