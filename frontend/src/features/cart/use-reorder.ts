import { useRouter } from "next/navigation";
import { maxQuantity, type CartLine } from "./mock-cart";
import { useCart } from "./use-cart";

export function useReorder(items: CartLine[]) {
  const router = useRouter();
  const cart = useCart();
  const overflow = items.some(line => line.quantity + (cart.items.find(i=>i.optionId===line.optionId)?.quantity ?? 0)>maxQuantity);

  function reorder(){
    for(const line of items){
      const existing = cart.items.find(i=>i.optionId===line.optionId);
      cart.update({...existing ?? line,isAvailable:true},line.quantity+(existing?.quantity ?? 0));
    }
    router.replace("/cart");
  }

  return {overflow, reorder};
}
