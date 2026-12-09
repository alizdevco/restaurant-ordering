import Image from "next/image";
export function LogoIntro() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-1 hidden place-items-center bg-venous-orange motion-safe:grid motion-safe:animate-intro-dismiss"
      aria-hidden="true"
    >
      <Image
        className="h-auto w-[clamp(6rem,26vw,9rem)] motion-safe:animate-logo-enter"
        src="/venous/logo.webp"
        alt=""
        width={144}
        height={144}
        preload
        unoptimized
      />
    </div>
  );
}
