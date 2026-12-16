"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { VenousMark } from "@/shared/ui/atoms/venous-mark";
import { addressMaxLength, demoCode, demoProfile, digits, mobile, resendSeconds, verify, type DemoProfile } from "./demo-auth";
import { readDemoProfile, setDemoSession, useSession } from "./use-session";
import { Account } from "./account";
import styles from "./login.module.css";

type Props = {
  onClose: () => void;
  onVerified?: (phone: string) => void;
  checkout?: boolean;
};

const link = "min-h-11 border-0 bg-transparent p-0 text-venous-accent font-bold";
const primary = "mt-4 w-full min-h-13 rounded-md bg-venous-accent text-white font-bold border-0 hover:bg-venous-muted";

export function LoginDialog({ onClose, onVerified, checkout }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { phone, profile } = useSession();
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const registering = verifiedPhone || (phone && !profile);
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<{ phone: string; start: number }>();
  const [editing, setEditing] = useState(true);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState("");
  const confirming = challenge && !editing;
  const title = registering ? "تکمیل ثبت‌نام" : phone ? "حساب من" : confirming ? "تأیید شماره موبایل" : "ورود یا ثبت‌نام";

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    input.current?.focus();
  }, [title]);

  useEffect(() => {
    if (!challenge) return;
    const timer = setInterval(() => {
      const left = resendSeconds - Math.floor((Date.now() - challenge.start) / 1000);
      setRemaining(Math.max(0, left));
      if (left <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  function requestCode() {
    const valid = mobile(number);
    if (!valid) {
      setError("شماره موبایل را با ۰۹ و در ۱۱ رقم وارد کنید.");
      input.current?.focus();
      return;
    }
    if (challenge?.phone !== valid || Date.now() - challenge.start >= resendSeconds * 1000) {
      setChallenge({ phone: valid, start: Date.now() });
      setRemaining(resendSeconds);
    }
    setError("");
    setCode("");
    setEditing(false);
    input.current?.focus();
  }

  function finishLogin(verified: string, account: DemoProfile) {
    setDemoSession(verified, account);
    dialog.current?.close();
    onClose();
    onVerified?.(verified);
  }

  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const address = String(form.address ?? "").trim() || undefined;
    const result = demoProfile.safeParse({ ...form, address });
    if (!result.success) {
      const fieldName = result.error.issues[0].path[0];
      setError(fieldName === "address" ? "نشانی باید حداکثر ۵۰۰ نویسه باشد." : "نام و نام خانوادگی را کامل وارد کنید.");
      const field = event.currentTarget.elements.namedItem(String(fieldName));
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }
    finishLogin(verifiedPhone || phone, result.data);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!confirming) return requestCode();
    const message = verify(code, (Date.now() - challenge.start) / 1000);
    if (message) {
      setError(message);
      input.current?.select();
      return;
    }
    const account = readDemoProfile(challenge.phone);
    if (account) return finishLogin(challenge.phone, account);
    setError("");
    setVerifiedPhone(challenge.phone);
    setChallenge(undefined);
  }

  return (
    <dialog ref={dialog} className={phone && profile ? styles.sheet + " " + styles.account : styles.sheet} aria-labelledby="login-title"
      onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      {phone && profile ? <Account phone={phone} profile={profile} close={onClose} /> : <div className={styles.layout}>
        <button type="button" aria-label="بستن" className={styles.close} onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M4 4l12 12M4 16 16 4" />
          </svg>
        </button>
        <div className={styles.masthead}>
          <div className="grid justify-items-center gap-1">
            <VenousMark coral className="size-11 sm:size-13" />
            <strong className="text-xl font-extrabold">کباب ونوس</strong>
          </div>
        </div>
        <div className={styles.panel}>
          <h2 id="login-title" className="mt-0 mb-1 text-[22px] font-extrabold">{title}</h2>
          {registering ? (
            <form key="register" onSubmit={register} onChange={() => setError("")} noValidate>
              <div className="mt-4 grid gap-3 text-sm font-bold">
                <label>نام
                  <input ref={input} name="firstName" required autoComplete="given-name" maxLength={100}
                    className={styles.nameInput} aria-describedby={error ? "name-error" : undefined} />
                </label>
                <label>نام خانوادگی
                  <input name="lastName" required autoComplete="family-name" maxLength={100}
                    className={styles.nameInput} aria-describedby={error ? "name-error" : undefined} />
                </label>
                <label>نشانی تحویل <span className="font-normal text-venous-muted">(اختیاری)</span>
                  <input name="address" autoComplete="street-address" maxLength={addressMaxLength}
                    className={styles.nameInput} placeholder="خیابان، کوچه، پلاک و واحد" />
                </label>
              </div>
              {error && <p id="name-error" role="alert">{error}</p>}
              <button type="submit" className={primary}>ثبت‌نام و ادامه</button>
              {phone && <button type="button" className={link} onClick={() => { setDemoSession("", null); onClose(); }}>خروج از حساب</button>}
            </form>
          ) : (
            <form key={title} onSubmit={submit} noValidate>
              {!confirming ? (
                <>
                  <p>{checkout ? "برای ادامهٔ سفارش، شماره موبایلتان را وارد کنید." : "شماره موبایلتان را وارد کنید."}</p>
                  <input ref={input} type="tel" inputMode="numeric" dir="ltr" autoComplete="tel" aria-label="شماره موبایل"
                    className="mt-3 h-13 w-full rounded-md border border-solid border-venous-gold/60 bg-white px-4 tracking-widest text-venous-ink"
                    placeholder="0912 345 6789" value={number} maxLength={20} aria-invalid={!!error} aria-describedby={error ? "login-error" : undefined}
                    onChange={event => { setNumber(digits(event.target.value)); setError(""); }} />
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <bdi className="font-bold tracking-wider">{challenge.phone}</bdi>
                    <button type="button" className={link} onClick={() => { setEditing(true); setError(""); }}>ویرایش شماره</button>
                  </div>
                  <p role="status">کد تأیید <strong dir="ltr">{demoCode}</strong> را وارد کنید.</p>
                  <div dir="ltr" className="relative mx-auto my-3 grid max-w-64 grid-cols-4 gap-3">
                    {Array.from(demoCode, (_, index) => (
                    <span key={index} aria-hidden="true" className={`grid h-12 place-items-center border-0 border-b-2 border-solid text-2xl font-bold ${error ? "border-venous-accent" : index === Math.min(code.length, demoCode.length - 1) ? styles.activeDigit : "border-venous-gold/60"}`}>
                        {code[index]}
                      </span>
                    ))}
                    <input ref={input} aria-label="کد تأیید" inputMode="numeric" autoComplete="one-time-code"
                      aria-invalid={!!error} aria-describedby={error ? "login-error" : undefined} value={code} className="absolute inset-0 size-full cursor-text rounded-lg border-0 bg-transparent text-transparent caret-transparent selection:bg-transparent selection:text-transparent"
                      onChange={event => { setCode(digits(event.target.value).replace(/\D/g, "").slice(0, demoCode.length)); setError(""); }} />
                  </div>
                  <div className="text-center text-sm text-venous-muted">
                    {remaining ? <span className="inline-block leading-11">ارسال مجدد تا {remaining.toLocaleString("fa-IR")} ثانیه</span>
                      : <button type="button" className={link} onClick={requestCode}>ارسال مجدد کد</button>}
                  </div>
                </>
              )}
              {error && <p id="login-error" role="alert" className="text-venous-accent">{error}</p>}
              <button type="submit" className={primary}>{confirming ? "تأیید و ادامه" : "دریافت کد تأیید"}</button>
            </form>
          )}
        </div>

      </div>}
    </dialog>
  );
}
