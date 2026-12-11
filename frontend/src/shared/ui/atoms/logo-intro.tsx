import { VenousMark } from "./venous-mark";

export function LogoIntro() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 hidden place-items-center bg-venous-orange motion-safe:grid motion-safe:animate-intro-dismiss"
      aria-hidden="true"
    >
      <VenousMark className="size-[clamp(6rem,26vw,9rem)] motion-safe:animate-logo-enter" />
    </div>
  );
}
