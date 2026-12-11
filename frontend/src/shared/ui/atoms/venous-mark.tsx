import Image from "next/image";

export function VenousMark({ className }: { className: string }) {
  return (
    <Image
      className={className}
      src="/venous/logo.webp"
      alt=""
      width={144}
      height={144}
      loading="eager"
      unoptimized
    />
  );
}
