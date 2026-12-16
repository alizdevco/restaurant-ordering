"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { loadCart, saveCart, setCartItem, storageKey, type CartLine } from "./mock-cart";

type CartStore = {
  items: CartLine[];
  memoryOnly: boolean;
  ready: boolean;
  clear: () => void;
  update: (choice: Parameters<typeof setCartItem>[1], quantity: number) => void;
};

export const useCart = create<CartStore>((set, get) => ({
  items: [],
  memoryOnly: false,
  ready: false,
  clear: () => set({ items: [], memoryOnly: !saveCart([]) }),
  update(choice, quantity) {
    const current = get().items;
    const items = setCartItem(current, choice, quantity);
    if (items !== current) set({ items, memoryOnly: !saveCart(items) });
  },
}));

export function useCartStorage() {
  useEffect(() => {
    function restore(event?: StorageEvent) {
      if (event?.key && event.key !== storageKey) return;
      if (!useCart.getState().memoryOnly) useCart.setState({ items: loadCart(), ready: true });
    }
    restore();
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, []);
}
