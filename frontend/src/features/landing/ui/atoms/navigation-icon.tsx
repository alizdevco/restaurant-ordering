const paths = {
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m5 5 14 14M19 5 5 19",
  cart: "M5 8h14l2 13H3L5 8Zm4 2V6a3 3 0 0 1 6 0v4",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 8a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6H4Z",
};

export function NavigationIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      <path d={paths[name]} />
    </svg>
  );
}
