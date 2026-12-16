import { z } from "zod";

const namePart = z.string().trim().max(100).regex(/\p{L}/u);
export const addressMaxLength = 500;
export const demoAddress = z.string().trim().min(1).max(addressMaxLength);
export const demoProfile = z.object({ firstName: namePart, lastName: namePart, address: demoAddress.optional(), others: demoAddress.array().optional() });
export type DemoProfile = z.infer<typeof demoProfile>;

export const demoCode = "1234";
export const resendSeconds = 60;
export const lifetimeSeconds = 180;

export function digits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
}

export function mobile(value: string) {
  const local = digits(value).replace(/[\s()-]/g, "").replace(/^\+98/, "0");
  return /^09\d{9}$/.test(local) ? local : "";
}

export function verify(code: string, elapsed: number) {
  if (elapsed >= lifetimeSeconds) return "اعتبار کد تمام شده. کد جدید بگیرید.";
  if (code.length !== demoCode.length) return "کد چهاررقمی را کامل وارد کنید.";
  return code === demoCode ? "" : "کد تأیید اشتباه است. دوباره امتحان کنید.";
}
