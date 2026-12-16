import Image from "next/image";

import { StoryMarker } from "../atoms/story-marker";

type StoryChapterProps = {
  label: string;
  title: string;
  text: string;
  photos: readonly { src: string; alt: string; position: string }[];
};

export function StoryChapter({
  label,
  title,
  text,
  photos,
}: StoryChapterProps) {
  return (
    <li className="group grid grid-cols-[1rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[1fr_1rem_1fr] md:gap-x-8 lg:gap-x-12">
      <StoryMarker />
      <div className="col-start-2 row-start-1 md:col-start-3 md:py-6">
        <h3 className="m-0 text-base leading-6 font-bold text-venous-accent md:text-lg">
          {label}
        </h3>
        <p className="mt-1 mb-0 text-xl leading-relaxed font-extrabold md:text-2xl">
          {title}
        </p>
        <p className="mt-2 mb-0 max-w-[25rem] text-base leading-[1.95] text-pretty text-venous-muted">
          {text}
        </p>
      </div>
      <div className="col-start-2 mt-4 pb-10 group-last:pb-0 md:col-start-1 md:row-start-1 md:mt-0 md:pb-12">
        <div className="grid aspect-video auto-cols-fr grid-flow-col gap-2">
          {photos.map(({ src, alt, position }) => (
            <div key={src} className="relative overflow-hidden rounded-lg bg-venous-line">
              <Image
                src={src}
                alt={alt}
                fill
                sizes={photos.length === 1
                  ? "(min-width: 48rem) min(41vw, 432px), 85vw"
                  : "(min-width: 48rem) min(20vw, 212px), 42vw"}
                className={`object-cover ${position}`}
              />
            </div>
          ))}
        </div>
      </div>
    </li>
  );
}
