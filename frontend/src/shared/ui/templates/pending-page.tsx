import Link from "next/link";

export function PendingPage({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-xl px-venous-gutter py-16 text-venous-ink">
      <h1 className="m-0 text-3xl font-bold">{title}</h1>
      <p className="mt-3 mb-5 text-venous-muted">
        این بخش در حال آماده‌سازی است.
      </p>
      <Link href="/" className="text-venous-accent underline-offset-4">
        بازگشت به صفحهٔ اصلی
      </Link>
    </main>
  );
}
