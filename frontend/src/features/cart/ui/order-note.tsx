import { useRef, useState } from "react";

const suggestions = [
  ["تماس", "لطفاً قبل از رسیدن تماس بگیرید."],
  ["محل سفارش", "لطفاً سفارش را جلوی در تحویل دهید."],
  ["فاکتور", "لطفاً فاکتور را همراه سفارش بفرستید."],
];

export function OrderNote({ note, save }: { note: string; save: (note: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(note);
  const value = draft.trim();
  const hint = "اگر سفارشتان نیاز به توضیحات دارد، اینجا بنویسید.";

  return (
    <>
      <button type="button" aria-haspopup="dialog"
        className="mt-4 flex w-full items-center gap-3 border-0 border-y border-solid border-venous-line bg-transparent px-0 py-4 text-start text-venous-ink hover:bg-venous-cream/30"
        onClick={() => {
          setDraft(note);
          dialog.current?.showModal();
        }}>
        <svg aria-hidden="true" className="size-6 shrink-0 text-venous-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 8h10M7 12h10M12 16h5" />
        </svg>
        <span className="min-w-0 flex-1">
          <strong className="block text-sm">توضیحات روی سفارش</strong>
          <span className="mt-1 block truncate text-sm text-venous-muted">{note || hint}</span>
        </span>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 5-7 7 7 7" /></svg>
      </button>
      <dialog ref={dialog} aria-labelledby="note-heading" data-order-note=""
        className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-lg overscroll-contain rounded-t-3xl border-0 bg-venous-surface p-0 text-venous-ink backdrop:bg-black/35"
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}>
        <div className="px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto h-1 w-10 rounded-full bg-venous-line" />
          <div className="my-2 flex items-center justify-between">
            <h2 id="note-heading" className="m-0 text-lg">توضیحات روی سفارش</h2>
            <button type="button" aria-label="بستن" className="grid size-11 place-items-center border-0 bg-transparent text-venous-muted" onClick={() => dialog.current?.close()}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m5 5 14 14M19 5 5 19" /></svg>
            </button>
          </div>
          <textarea aria-labelledby="note-heading" rows={4} maxLength={500} placeholder={hint}
            className="resize-none leading-6" value={draft} onChange={event => setDraft(event.target.value)} />
          <div className="my-4 flex flex-wrap gap-2">
            {suggestions.map(([label, message]) => {
              const next = [value, message].filter(Boolean).join("\n");
              return (
                <button key={label} type="button" disabled={value.includes(message) || next.length > 500}
                  className="min-h-11 rounded-full border border-solid border-venous-line bg-white px-3 text-sm! font-semibold text-venous-muted enabled:hover:border-venous-accent disabled:opacity-50"
                  onClick={() => setDraft(next)}>{label}</button>
              );
            })}
          </div>
          <button type="button" disabled={value === note}
            className="min-h-12 w-full rounded-xl border-0 bg-venous-accent font-bold text-white disabled:bg-venous-line disabled:text-venous-muted"
            onClick={() => {
              save(value);
              dialog.current?.close();
            }}>
            {note && !value ? "حذف توضیحات" : "ثبت توضیحات"}
          </button>
        </div>
      </dialog>
    </>
  );
}
