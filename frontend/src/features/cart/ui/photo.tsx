import { useState } from "react";
import Image from "next/image";
import { getMenuImage } from "@/shared/config/menu-image";
import { VenousMark } from "@/shared/ui/atoms/venous-mark";
export function Photo({ url }: { url?: string | null }) {
  const photo = getMenuImage(url ?? null);
  const [failed, setFailed] = useState(false);
  return photo && !failed ? <Image {...photo} onError={() => setFailed(true)} width={96} height={96} alt="" className="size-full rounded-full object-cover mix-blend-multiply contrast-125 brightness-105" />
    : <VenousMark coral className="size-1/2 opacity-50" />;
}

