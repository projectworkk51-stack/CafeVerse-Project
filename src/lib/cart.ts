"use client";
import { useEffect, useState } from "react";

export type Cart = Record<string, number>; // menu item id -> quantity

export function useCart(slug: string) {
  const key = `cart:${slug}`;
  const [items, setItems] = useState<Cart>({});
  useEffect(() => {
    try { setItems(JSON.parse(sessionStorage.getItem(key) ?? "{}")); } catch { setItems({}); }
  }, [key]);

  function change(id: string, by: number) {
    setItems((old) => {
      const next = { ...old, [id]: Math.min(20, Math.max(0, (old[id] ?? 0) + by)) };
      if (!next[id]) delete next[id];
      try { sessionStorage.setItem(key, JSON.stringify(next)); } catch {}
      return next;
    });
  }
  return { items, change };
}
