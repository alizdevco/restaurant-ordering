import { useRef } from "react";
import { addressMaxLength } from "@/features/auth/demo-auth";
import { restaurantAddress } from "@/shared/config/restaurant";
import { courierFee, price, type Details } from "../checkout";

export const choice = "flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border border-solid border-venous-line bg-white px-3 py-2 text-sm font-medium has-checked:border-venous-accent has-checked:bg-venous-paper has-checked:font-bold [&_input]:m-0 [&_input]:size-4 [&_input]:shrink-0 [&_input]:cursor-pointer";

type Props = {
  details: Details;
  change: (details: Details) => void;
  savedAddress?: string;
  saveAddress: (address: string) => void;
};

const deliveryChoice = choice + " flex-row-reverse justify-between gap-4 py-3";
const textAction = "min-h-11 cursor-pointer border-0 bg-transparent p-0 text-sm! font-bold text-venous-accent";

export function OrderDetails({ details, change, savedAddress, saveAddress }: Props) {
  const addressInput = useRef<HTMLInputElement>(null);
  const changeAddress = useRef<HTMLButtonElement>(null);
  const courier = details.method === "courier";
  const editing = courier && (!savedAddress || details.address !== null);

  function patch(fields: Partial<Details>) {
    change({ ...details, ...fields });
  }

  function closeEditor() {
    patch({ address: null });
    requestAnimationFrame(() => changeAddress.current?.focus());
  }

  return (
    <div className="mb-6">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-2">
        <h2 id="delivery-heading" className="m-0 text-base font-extrabold">روش تحویل سفارش</h2>
        {courier && savedAddress && !editing && (
          <button ref={changeAddress} type="button" className={textAction} onClick={() => {
            patch({ address: savedAddress });
            requestAnimationFrame(() => addressInput.current?.focus());
          }}>
            تغییر نشانی
          </button>
        )}
      </div>
      <fieldset aria-labelledby="delivery-heading" className="m-0 grid min-w-0 gap-2 border-0 p-0">
        <label className={deliveryChoice}>
          <input type="radio" name="delivery" aria-labelledby="delivery-courier" aria-describedby="courier-fee courier-destination"
            checked={courier} onChange={() => patch({ method: "courier" })} />
          <span className="min-w-0">
            <span id="delivery-courier">ارسال با پیک</span>
            <span id="courier-fee" className="ms-2 whitespace-nowrap text-xs font-normal text-venous-muted">{price(courierFee)}</span>
            <span id="courier-destination" className="mt-1 block wrap-anywhere text-xs leading-5 font-normal text-venous-muted">
              {savedAddress || "نشانی تحویل را وارد کنید"}
            </span>
          </span>
        </label>
        {editing && (
          <div className="rounded-lg bg-venous-cream/55 p-3 text-sm">
            <label className="block font-semibold">
              نشانی تحویل در قائمشهر
              <input ref={addressInput} required autoComplete="street-address"
                placeholder="خیابان، کوچه، پلاک و واحد" pattern=".*\S.*" maxLength={addressMaxLength}
                value={details.address ?? ""} onChange={event => patch({ address: event.target.value })} />
            </label>
            <div className="mt-1 flex flex-wrap gap-4">
              <button type="button" className={textAction} onClick={() => {
                if (!addressInput.current?.reportValidity()) return;
                saveAddress(addressInput.current.value.trim());
                closeEditor();
              }}>
                ذخیره نشانی
              </button>
              {savedAddress && <button type="button" className={textAction} onClick={closeEditor}>انصراف</button>}
            </div>
          </div>
        )}
        <label className={deliveryChoice}>
          <input type="radio" name="delivery" aria-labelledby="delivery-pickup" aria-describedby="restaurant-destination"
            checked={!courier} onChange={() => patch({ method: "pickup" })} />
          <span className="min-w-0">
            <span id="delivery-pickup">دریافت حضوری از کباب ونوس</span>
            <span id="restaurant-destination" className="mt-1 block text-xs leading-5 font-normal text-venous-muted">{restaurantAddress}</span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}
