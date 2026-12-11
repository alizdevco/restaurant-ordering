import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import "./globals.css";

const vazirmatn = localFont({
  src: "./fonts/vazirmatn.woff2",
  weight: "100 900",
  display: "swap",
});
export const metadata: Metadata = {
  title: "کباب ونوس | کته و کباب در قائمشهر",
  description:
    "منوی رستوران کباب ونوس در قائمشهر، از سینی‌های کباب تا کته و جوجه‌کباب.",
  other: { "page-type": "place", "site-kind": "other", "page-kind": "place" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-type="place">
      <body className={vazirmatn.className}>{children}</body>
    </html>
  );
}
