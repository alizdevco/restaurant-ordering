import { Photo } from "../cart/ui/photo";
import { useReorder } from "../cart/use-reorder";
import { useCartStorage } from "../cart/use-cart";
import { VenousMark } from "@/shared/ui/atoms/venous-mark";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { restaurantAddress } from "@/shared/config/restaurant";
import { stageAt, useOrderActivity } from "../cart/demo-orders";
import { demoAddress, demoProfile, type DemoProfile } from "./demo-auth";
import { profileAddresses, setDemoSession, withAddresses } from "./use-session";
import styles from "./login.module.css";

const paths = {
  orders:"M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2z M9 9h6m-6 5h4",
  addresses:"M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  contact:"M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-4 1Q4 18 3 6q0-3 1-3",
  logout:"M11 4H4v16h7m-2-8h12m-5-5 5 5-5 5",
  edit:"M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4",
  close:"M5 5l14 14M5 19 19 5", back:"M4 12h16m-7-7 7 7-7 7", next:"m14 6-6 6 6 6"
};
function Icon({name}:{name:keyof typeof paths}){
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
const titles = {home:"حساب من",orders:"سفارش‌های من",addresses:"آدرس‌های من",contact:"ارتباط با رستوران",logout:"خروج از حساب",edit:"ویرایش پروفایل",add:"افزودن آدرس",change:"ویرایش آدرس",remove:"حذف آدرس"};
type View = keyof typeof titles;
const plain="inline-flex min-h-11 items-center justify-center gap-2 border-0 bg-transparent p-0 text-sm! font-bold";
const primary=plain+" w-full rounded-xl min-h-12";
const link="flex min-h-12 items-center justify-between gap-2 text-inherit no-underline";
const divider="border-0 border-b border-solid border-venous-line";

export function Account({phone,profile,close}:{phone:string;profile:DemoProfile;close:()=>void}){
  const [view,setView]=useState<View>("home");
  const [index,select]=useState(0);
  const [error,setError]=useState("");
  const heading=useRef<HTMLHeadingElement>(null);
  const drag=useRef<number|null>(null);
  const addresses=profileAddresses(profile);
  const {orders, active, now} = useOrderActivity();
  useCartStorage();
  const last = orders.find(order => stageAt(order,now)===3);
  const {overflow,reorder} = useReorder(last?.items ?? []);
  const addressView=["add","change","remove"].includes(view);
  useEffect(()=>{
    heading.current?.focus();
    heading.current?.closest("dialog")?.scrollTo(0,0);
  },[view]);


  function go(next:View){setError("");setView(next)}
  function save(list:string[]){
    setDemoSession(phone,withAddresses(profile,list));
    go("addresses");
  }
  return <div className="px-5 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] text-start text-sm sm:px-6 sm:pt-4">
    <div className={view==="home"?styles.profile:undefined}>
    <div className="grid h-5 touch-none place-items-center sm:hidden" onPointerDown={e=>{
      drag.current=e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerUp={e=>{if(drag.current!==null && e.clientY-drag.current>65) close();drag.current=null}}>
      <span className="h-1 w-10 rounded-full bg-venous-line"/>
    </div>
    <div className="flex items-center gap-2">
      {view!=="home" && <button className={plain+" w-11"} aria-label="بازگشت" onClick={()=>go(addressView?"addresses":"home")}><Icon name="back"/></button>}
      <h2 id="login-title" ref={heading} tabIndex={-1} className="m-0 grow text-lg font-extrabold outline-none!">{titles[view]}</h2>
      <button className={plain+" w-11"} aria-label="بستن" onClick={close}><Icon name="close"/></button>
    </div>
    {view==="home" && <div className="relative flex items-center gap-3 pt-2 pb-6">
      <VenousMark coral className="pointer-events-none absolute end-5 size-28 bg-white! opacity-[0.07]"/>
      <span className="grid size-14 place-items-center rounded-full bg-venous-cream text-2xl font-bold text-venous-accent">{profile.firstName[0]}</span>
      <div className="min-w-24 grow basis-24"><strong className="block text-base wrap-anywhere">{profile.firstName} {profile.lastName}</strong>
      <bdi dir="ltr" className="text-amber-100">{phone}</bdi></div>
      <button aria-label="ویرایش پروفایل" className={plain+" relative rounded-full bg-white/10 px-3"} onClick={()=>go("edit")}><Icon name="edit"/>ویرایش</button>
    </div>}
    </div>
    {view==="home" && <div className={styles.shortcuts}>
      {(["orders","addresses","contact"] as const).map(item=>
        <button key={item} aria-label={titles[item]} onClick={()=>go(item)}>
          <svg width="48" height="46" viewBox="0 0 48 46" fill="none" stroke="#923721" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="24" cy="24" r="19" fill="#faecd5" stroke="none"/>
            {item==="orders"?<><path d="M12 16h24l2 23H10Z" fill="#fffaf1"/><path d="M18 20v-8a6 6 0 0 1 12 0v8M19 29l4 4 7-8"/></>:
            item==="addresses"?<><ellipse cx="24" cy="38" rx="13" ry="3" stroke="#cda365"/><path d="M36 17q0 8-12 20Q12 25 12 17a12 12 0 1 1 24 0Z" fill="#fffaf1"/><circle cx="24" cy="17" r="4" fill="#ce5536"/></>:
            <><path d="M10 26v-5a14 14 0 0 1 28 0v9q0 8-12 8"/><rect x="8" y="20" width="7" height="13" rx="3" fill="#fffaf1"/><rect x="33" y="20" width="7" height="13" rx="3" fill="#fffaf1"/><path d="M22 38h5" strokeWidth="4"/></>}
          </svg>
          <strong>{item==="contact"?"پشتیبانی":titles[item]}</strong>
          <small>{item==="contact"?"تماس با ما":item==="orders"?orders.length.toLocaleString("fa-IR")+" سفارش":addresses.length.toLocaleString("fa-IR")+" آدرس"}</small>
        </button>)}
    </div>}
    {(view==="orders" || view==="home") && (view==="home"?active:orders).map(order=>{
      const stage=stageAt(order,now);
      const status=["در انتظار تأیید","در حال آماده‌سازی",order.method==="pickup"?"آمادهٔ دریافت":"در مسیر تحویل","تحویل شده"][stage] ?? "لغو شده";
      return <Link key={order.number} href={"/cart?track="+order.number} onClick={close} className={link+" mt-3 rounded-xl bg-venous-cream p-3"}>
        <span className="grid size-12 shrink-0 place-items-center"><Photo url={order.imageUrl}/></span>
        <div><strong className="flex items-center gap-2">{stage>=0 && stage<3 && <span className="size-2 rounded-full bg-emerald-700 motion-safe:animate-pulse"/>}{status}</strong>
        <span className="mt-1 block text-xs text-venous-muted">سفارش {order.number.toLocaleString("fa-IR",{useGrouping:false})} · {new Date(order.created).toLocaleDateString("fa-IR")}</span></div>
        <span className="flex items-center font-bold text-venous-accent">{view==="home"?"پیگیری سفارش":"مشاهده"}<Icon name="next"/></span>
      </Link>
    })}
    {view==="orders" && !orders.length && <p>هنوز سفارشی ثبت نکردی.</p>}
    {view==="home" && <>
      {last && <section className="mb-4">
        <div className="flex items-center justify-between pt-2"><strong>آخرین سفارش</strong>
          <button data-accent className={plain} onClick={()=>go("orders")}>مشاهده همه <Icon name="next"/></button>
        </div>
        <div className="rounded-2xl border border-solid border-venous-line bg-white p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-20 shrink-0 place-items-center"><Photo url={last.imageUrl}/></span>
            <div className="min-w-0">
              <strong className="block truncate text-base">{last.items[0].name} {last.items[0].sizeName}</strong>
              <span className="my-1 block truncate text-venous-muted">{last.items[0].quantity.toLocaleString("fa-IR")} عدد {last.items.slice(1).map(i=>" + "+i.name).join("")}</span>
              <span className="text-xs text-venous-muted">{new Date(last.created).toLocaleDateString("fa-IR",{day:"numeric",month:"long",year:"numeric"})}</span>
            </div>
          </div>
          {overflow && <p>تعداد اقلام از ظرفیت سبد بیشتر است.</p>}
          <button data-primary disabled={overflow} className={primary+" mt-3"} onClick={()=>{reorder();close()}}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M4 10a8 8 0 1 1 1 7M4 4v7h7"/></svg>سفارش مجدد
          </button>
        </div>
      </section>}
      <a className={link+" "+divider+" mt-3 font-bold"} href="tel:+981142040004"><Icon name="contact"/><span className="grow">ارتباط با رستوران</span><bdi dir="ltr" className="text-xs text-venous-muted">۰۱۱ ۴۲۰۴ ۰۰۰۴</bdi></a>
      <button data-accent className={plain+" mt-2"} onClick={()=>go("logout")}><Icon name="logout"/>خروج از حساب</button>
    </>}
    {view==="edit" && <form className="mt-4 grid gap-4" onSubmit={e=>{
      e.preventDefault();
      const result=demoProfile.safeParse({...profile,...Object.fromEntries(new FormData(e.currentTarget))});
      if(!result.success) return setError("نام و نام خانوادگی را کامل وارد کنید.");
      setDemoSession(phone,result.data);go("home");
    }}>
      <label>نام<input className={styles.nameInput} name="firstName" defaultValue={profile.firstName} maxLength={100} required/></label>
      <label>نام خانوادگی<input className={styles.nameInput} name="lastName" defaultValue={profile.lastName} maxLength={100} required/></label>
      <button data-primary className={primary}>ذخیره تغییرات</button>
    </form>}
    {view==="addresses" && <>
      {!addresses.length && <p>هنوز آدرسی ثبت نکردی.</p>}
      {addresses.map((value,i)=><div key={value} className={divider+" py-2"}>
        <p className="wrap-anywhere">{value}</p>
        <div className="flex flex-wrap items-center gap-4">
          {i===0?<strong className="grow text-emerald-800">پیش‌فرض</strong>:<button className={plain+" me-auto"} onClick={()=>save([value,...addresses.filter(a=>a!==value)])}>انتخاب پیش‌فرض</button>}
          <button className={plain} onClick={()=>{select(i);go("change")}}>ویرایش</button>
          <button className={plain} data-accent onClick={()=>{select(i);go("remove")}}>حذف</button>
        </div>
      </div>)}
      <button className={primary+" mt-4"} data-primary onClick={()=>go("add")}>افزودن آدرس</button>
    </>}
    {(view==="add" || view==="change") && <form className="my-4 grid gap-4" onSubmit={e=>{
      e.preventDefault();
      const value=demoAddress.safeParse(new FormData(e.currentTarget).get("address")).data;
      if(!value) return setError("نشانی تحویل را وارد کنید.");
      if(addresses.some((a,i)=>a===value && (view==="add" || i!==index))) return setError("این آدرس قبلاً ثبت شده.");
      save(view==="add"?[...addresses,value]:addresses.map((a,i)=>i===index?value:a));
    }}>
      <label>نشانی تحویل<textarea className={styles.nameInput} name="address" rows={3} maxLength={500} required defaultValue={view==="change"?addresses[index]:""} placeholder="خیابان، کوچه، پلاک و واحد"/></label>
      <button data-primary className={primary}>ذخیره آدرس</button>
    </form>}
    {error && <p role="alert" className="text-venous-accent">{error}</p>}
    {view==="contact" && <>
      <p>{restaurantAddress}</p>
      <a className={link} href="tel:+981142040004">تماس با ونوس <bdi dir="ltr">۰۱۱ ۴۲۰۴ ۰۰۰۴</bdi></a>
      <a className={link} href={"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(restaurantAddress)} target="_blank" rel="noopener noreferrer">مسیریابی <Icon name="next"/></a>
    </>}
    {(view==="logout" || view==="remove") && <>
      <p className="wrap-anywhere">{view==="logout"?"از حساب کاربری خارج می‌شی؟":addresses[index]}</p>
      <button className={primary} data-primary onClick={()=>go(addressView?"addresses":"home")}>انصراف</button>
      <button className={primary} data-accent onClick={()=>{
        if(view==="remove") return save(addresses.filter((_,i)=>i!==index));
        setDemoSession("",null);close();
      }}>{view==="logout"?"تأیید خروج":"تأیید حذف"}</button>
    </>}
  </div>
}