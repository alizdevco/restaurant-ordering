import { VenousMark } from "./venous-mark";

export function LogoIntro() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 hidden place-items-center bg-venous-surface intro:motion-safe:grid intro:motion-safe:animate-intro-dismiss"
      aria-hidden="true"
    >
      <VenousMark coral className="size-22 motion-safe:animate-logo-enter" />
    </div>
  );
}
