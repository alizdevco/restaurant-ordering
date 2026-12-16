import styles from "./story-marker.module.css";

export function StoryMarker() {
  return (
    <div
      aria-hidden="true"
      className={`${styles.track} relative top-3 md:top-9 col-start-1 row-span-2 row-start-1 flex justify-center text-venous-indicator md:col-start-2 md:row-span-1`}
    >
      <span className="absolute inset-y-0 w-px bg-venous-line group-last:hidden">
        <span className={`${styles.fill} block size-full origin-top bg-current`} />
      </span>
      <span className="relative grid size-4 -translate-y-1/2 place-items-center rounded-full bg-venous-surface ring-1 ring-current ring-inset">
        <span className={`${styles.dot} size-2 rounded-full bg-current`} />
      </span>
    </div>
  );
}
