import { VenousMark } from "@/shared/ui/atoms/venous-mark";

function HornFlourish() {
  return (
    <svg
      viewBox="0 0 174 68"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      className="min-w-0 flex-1 last:-scale-x-100"
    >
      <path d="M173 16C152 18 143 57 113 57S78 12 41 12C3 12 3 55 29 55C51 55 51 29 37 29C28 29 26 39 33 41" />
      <path d="M168 34C148 64 116 76 90 52C74 38 63 18 41 18C17 18 12 43 26 48" strokeWidth=".7" />
      <path d="M155 15C140 36 131 44 117 44C93 44 88 4 113 4C132 4 132 26 119 26C110 26 111 15 117 16M99 35C85 20 80 10 64 6" />
      <path d="M75 41C91 58 99 64 107 66M134 32Q142 25 148 15" strokeDasharray="1 4" />
      <path d="m55 36 4 5-4 5-4-5z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FooterEmblem() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex w-full max-w-[28rem] items-center gap-3 text-venous-gold md:gap-4"
    >
      <HornFlourish />
      <VenousMark coral className="size-14 shrink-0 md:size-19" />
      <HornFlourish />
    </div>
  );
}
