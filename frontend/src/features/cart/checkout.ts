export const stages = ["سبد خرید", "تأیید نهایی و پرداخت"] as const;
export type Details = {
  method: "pickup" | "courier";
  phone: string;
  address: string | null;
  note: string;
};

export const initialDetails: Details = {
  method: "pickup", phone: "", address: null, note: "",
};


export const courierFee = 45000;

export function orderTotal(subtotal: number, method: Details["method"]) {
  const fee = method === "courier" ? courierFee : 0;
  return { fee, total: subtotal + fee };
}

export const price = (amount: number) => amount.toLocaleString("fa-IR") + " تومان";
