import Image from "next/image";

type VenousMarkProps = {
  className: string;
  coral?: boolean;
};

export function VenousMark({ className, coral = false }: VenousMarkProps) {
  if (coral) {
    return (
      <span
        aria-hidden="true"
        className={`block bg-venous-coral mask-[url('/venous/logo.webp')] mask-contain mask-center mask-no-repeat ${className}`}
      />
    );
  }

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
