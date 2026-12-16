"use client";
import Link from "next/link";
import {useOrderActivity} from "../demo-orders";

export function OrderLinks(){
  const {active:orders}=useOrderActivity();
  if(!orders.length) return null;
  return <nav aria-label="سفارش‌های من" className="flex flex-wrap justify-center gap-3 bg-venous-cream py-3">
    {orders.map(order=><Link className="grid min-h-11 place-items-center px-3 font-bold text-venous-accent" key={order.number} href={"/cart?track="+order.number}>
      پیگیری سفارش {order.number.toLocaleString("fa-IR",{useGrouping:false})} ←
    </Link>)}
  </nav>
}