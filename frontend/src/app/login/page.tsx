"use client";

import Link from "next/link";
import { useState } from "react";
import { LoginDialog } from "@/features/auth/login-dialog";
import { useSession } from "@/features/auth/use-session";

export default function LoginPage() {
  const [open, setOpen] = useState(true);
  const { phone, ready } = useSession();
  return (
    <main className="mx-auto max-w-md px-venous-gutter py-16 text-center text-venous-ink">
      <h1 className="text-2xl font-extrabold">ورود</h1>
      {phone && <p role="status">با شمارهٔ <bdi>{phone}</bdi> وارد شده‌اید.</p>}
      <button type="button" className="mx-auto my-6 block min-h-12 cursor-pointer rounded-lg border-0 bg-venous-accent px-6 text-white [font:inherit]" onClick={() => setOpen(true)}>
        {phone ? "حساب من" : "ورود با شماره موبایل"}
      </button>
      <Link href="/" className="text-venous-accent underline-offset-4">بازگشت به صفحهٔ اصلی</Link>
      {ready && open && <LoginDialog onClose={() => setOpen(false)} />}
    </main>
  );
}
