import Link from "next/link";
import { useReorder } from "../use-reorder";
import { useEffect, useRef, useState } from "react";
import { restaurantAddress } from "@/shared/config/restaurant";
import { saveOrder, stageAt, type DemoOrder } from "../demo-orders";
import { cartTotals } from "../mock-cart";

import { orderTotal, price } from "../checkout";
import { StageArt } from "./stage-art";

const action = "grid min-h-12 place-items-center rounded-lg border-0 px-3 text-sm! font-bold no-underline";
const primary = action+" bg-venous-accent text-white";
const row = "flex min-h-12 items-center justify-between gap-3";
const sheet = "fixed inset-x-0 top-auto bottom-0 m-auto mb-0 w-full max-w-lg rounded-t-3xl border-0 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-venous-ink backdrop:bg-black/35";

export function Tracking({order,phone}:{order:DemoOrder;phone:string}) {
  const {overflow,reorder} = useReorder(order.items);
  const cancel = useRef<HTMLDialogElement>(null);
  const invoice = useRef<HTMLDialogElement>(null);
  const [now,setNow] = useState(Date.now);
  const [expired,setExpired] = useState(false);
  const stage = stageAt(order,now);
  const pickup = order.method === "pickup";
  const finished = stage === -1 || stage === 3;
  const labels = ["ثبت سفارش","آماده‌سازی",pickup ? "آمادهٔ دریافت حضوری":"ارسال","تحویل"];
  const titles = ["منتظر تأیید رستورانیم","داریم سفارشت رو آماده می‌کنیم",pickup ? "سفارشت آماده‌ست":"سفارشت توی راهه","نوش جان!"];
  const {fee,total} = orderTotal(cartTotals(order.items).subtotalToman,order.method);
  const number = order.number.toLocaleString("fa-IR",{useGrouping:false});
  useEffect(()=>{
    document.getElementById("tracking-title")?.focus();
    window.scrollTo(0,0);
  },[]);
  useEffect(()=>{
    if (finished) return;
    function tick(){
      const time = Date.now();
      if(stageAt(order,time)!==0 && cancel.current?.open){
        cancel.current.close();
        setExpired(true);
      }
      setNow(time);
    }
    const timer = setInterval(tick,1000);
    document.addEventListener("visibilitychange",tick);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",tick)};
  },[order,finished]);

  function confirmCancel(){
    const time = Date.now();
    cancel.current?.close();
    setNow(time);
    if(stageAt(order,time)!==0) return setExpired(true);
    saveOrder(phone,{...order,cancelled:true});
  }

  return <section data-order-receipt="" className="mx-auto w-full max-w-lg pb-24 text-sm">
    <div className={row+" text-venous-muted"}><strong>پیگیری سفارش</strong><span>شمارهٔ سفارش {number}</span></div>
    <div className="py-4 text-center">
      <StageArt stage={stage} pickup={pickup}/>
      <h1 id="tracking-title" tabIndex={-1} aria-live="polite" className="mt-3 mb-1 text-xl font-extrabold outline-none!">{titles[stage] ?? "سفارشت لغو شد"}</h1>
      <p className="m-0 text-venous-muted">{stage===0 ? "سفارشت به دست ما رسیده و به‌زودی بررسی می‌شه." :
        stage===-1 ? order.online ? "بازگشت وجه در انتظار پردازش است." : "نیازی به پرداخت نیست." :
        stage===3 ? "ممنون که ونوس رو انتخاب کردی." :
        stage===2 && pickup ? "هنگام دریافت، شمارهٔ سفارش رو بگو." :
        pickup ? "زمان تقریبی آماده شدن از ثبت سفارش ۲۰ تا ۳۰ دقیقه" : "زمان تقریبی تحویل از ثبت سفارش ۳۰ تا ۴۵ دقیقه"}</p>
      {expired && <p role="status">آماده‌سازی شروع شده و دیگر امکان لغو نیست.</p>}
    </div>
    {stage>=0 && <ol className="mt-3 mb-7 flex list-none p-0 text-center text-xs">
      {labels.map((label,i)=><li key={label} aria-current={stage===i?"step":undefined} className={"relative flex-1 "+(stage===i?"font-bold text-venous-accent":"text-venous-muted")}>
        {i<3 && <span className={"absolute start-1/2 top-3 h-0.5 w-full "+(i<stage?"bg-venous-accent":"bg-venous-line")}/>}
        <span aria-hidden className={"relative mx-auto mb-2 grid size-6 place-items-center rounded-full "+(i<=stage?"bg-venous-accent text-white":"bg-venous-cream")}>{i<stage || stage===3?"✓":i===stage?"●":"○"}</span>{label}
      </li>)}
    </ol>}
    <div className="divide-y divide-venous-line border-0 border-y border-solid border-venous-line [&>*]:border-x-0 [&>*]:border-solid [&>*]:border-t-0 [&>*:last-child]:border-b-0">
      <div className="py-3"><strong>{pickup?"دریافت حضوری":"نشانی تحویل"}</strong>
        <div className="mt-1 flex items-center justify-between gap-2 text-venous-muted"><span className="wrap-anywhere">{order.address ?? restaurantAddress}</span>
        {pickup && <a className="shrink-0 text-venous-accent" href={"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(restaurantAddress)} target="_blank" rel="noopener noreferrer">مسیریابی</a>}</div>
      </div>
      <button className={row+" w-full bg-transparent px-0 text-sm! font-bold text-inherit"} onClick={()=>invoice.current?.showModal()}>جزئیات سفارش <span aria-hidden className="text-xl">‹</span></button>
      <a className={row+" font-bold text-inherit no-underline"} href="tel:+981142040004">تماس با رستوران <bdi dir="ltr" className="font-normal text-venous-muted">۰۱۱ ۴۲۰۴ ۰۰۰۴</bdi></a>
    </div>
    {stage===3 && <div className="mt-4 text-center">{order.rating ? "ممنون از امتیازت!" : "از سفارشت چقدر راضی بودی؟"}
      <div dir="ltr">{[1,2,3,4,5].map(n=><button key={n} aria-label={n+" از ۵"} aria-pressed={order.rating===n} className={"size-11 border-0 bg-transparent text-2xl! "+(n<=(order.rating??0)?"text-venous-accent":"text-venous-muted")} onClick={()=>saveOrder(phone,{...order,rating:n})}>{n<=(order.rating??0)?"★":"☆"}</button>)}</div></div>}
    <footer className="fixed inset-x-0 bottom-0 border-0 border-t border-solid border-venous-line bg-white px-venous-gutter pt-3 pb-[calc(.75rem+env(safe-area-inset-bottom))]">
      {finished && overflow && <p>تعداد اقلام از ظرفیت سبد بیشتر است.</p>}
      <div className="mx-auto grid max-w-lg auto-cols-fr grid-flow-col gap-3">
        {stage===0 && <button className={action+" bg-venous-cream text-venous-accent"} onClick={()=>cancel.current?.showModal()}>لغو سفارش</button>}
        {finished && <button className={primary} disabled={overflow} onClick={reorder}>سفارش مجدد</button>}
        <Link className={finished?action+" bg-venous-cream text-venous-muted":primary} href="/#menu">بازگشت به منو</Link>
      </div>
    </footer>
    <dialog ref={cancel} aria-labelledby="cancel-heading" className={sheet}>
      <h2 id="cancel-heading" className="mt-0 text-lg">از لغو سفارش مطمئنی؟</h2>
      <p>در صورت لغو، سفارش شما آماده نخواهد شد.</p>
      <button className={primary+" w-full"} onClick={()=>cancel.current?.close()}>حفظ سفارش</button>
      <button className={action+" mt-2 w-full bg-transparent text-venous-accent"} onClick={confirmCancel}>تأیید لغو سفارش</button>
    </dialog>
    <dialog ref={invoice} aria-label="جزئیات سفارش" className={sheet}>
      <strong>جزئیات سفارش {number}</strong>
      {order.items.map(i=><div key={i.optionId} className={row}><span>{i.quantity.toLocaleString("fa-IR")} × {i.name} {i.sizeName}</span><span>{price(i.priceToman*i.quantity)}</span></div>)}
      {order.note && <p className="wrap-anywhere">{order.note}</p>}
      <div className={row}>هزینه ارسال <span>{price(fee)}</span></div>
      <div className={row}>{order.online?"پرداخت آنلاین":"پرداخت هنگام دریافت"}<strong>{price(total)}</strong></div>
      <button className={primary+" mt-3 w-full"} onClick={()=>invoice.current?.close()}>بستن</button>
    </dialog>
  </section>
}