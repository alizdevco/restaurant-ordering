import { z } from "zod";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { lineSchema } from "./mock-cart";
import { useSession } from "../auth/use-session";

const schema = z.object({
  imageUrl:z.string().nullable().optional(), number:z.number().int(), created:z.number(), method:z.enum(["pickup","courier"]),
  address:z.string().nullable(), online:z.boolean(), items:lineSchema.array().min(1),
  note:z.string(), cancelled:z.boolean().optional(), rating:z.number().optional()
});
export type DemoOrder = z.infer<typeof schema>;

export function stageAt(order: DemoOrder, now: number) {
  const age = now - order.created;
  if (order.cancelled) return -1;
  if (age < 60000) return 0;
  if (age < 120000) return 1;
  return age < 180000 ? 2 : 3;
}

const useOrders = create<Record<string,DemoOrder[]>>(() => ({}));
const key = (phone:string) => "venous:orders:v1:"+phone;

function read(phone:string) {
  const memory = useOrders.getState()[phone];
  if (memory) return memory;
  try {
    return schema.array().parse(JSON.parse(sessionStorage.getItem(key(phone)) ?? "[]"));
  } catch { return []; }
}

export function saveOrder(phone:string, order:DemoOrder) {
  const orders = read(phone);
  const next = orders.some(o => o.number === order.number)
    ? orders.map(o => o.number === order.number ? order : o)
    : [order,...orders];
  useOrders.setState({[phone]:next});
  try { sessionStorage.setItem(key(phone), JSON.stringify(next)); }
  catch { /* Keep the current session usable in memory. */ }
}

export function useDemoOrders() {
  const {phone,ready} = useSession();
  const orders = useOrders(state => state[phone]);
  useEffect(() => {
    if (phone && !orders) useOrders.setState({[phone]:read(phone)});
  },[phone,orders]);
  return {phone, orders:orders ?? [], loaded:ready && (!phone || !!orders)};
}
export function useOrderActivity() {
  const { orders } = useDemoOrders();
  const [now, setNow] = useState(Date.now);
  const active = orders.filter(order => [0, 1, 2].includes(stageAt(order, now)));
  useEffect(() => {
    if (!active.length) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active.length]);
  return { orders, active, now };
}
