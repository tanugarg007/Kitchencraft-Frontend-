import { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext(null);
const KEY = "kk_cart";

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(items)); }, [items]);

  const add = (product, qty = 1) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x._id === product._id);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + qty };
        return next;
      }
      return [...prev, { _id: product._id, name: product.name, slug: product.slug, image: product.images?.[0], price: product.price, stockQty: product.stockQty, qty }];
    });
  };
  const remove = (id) => setItems((prev) => prev.filter((x) => x._id !== id));
  const setQty = (id, qty) => {
    const n = Number(qty);
    if (!n || n <= 0) { remove(id); return; }
    setItems((prev) => prev.map((x) => x._id === id ? { ...x, qty: Math.floor(n) } : x));
  };
  const clear = () => setItems([]);
  const count = items.reduce((s, x) => s + x.qty, 0);
  const total = items.reduce((s, x) => s + ((parseFloat((String(x.price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/) || ["0"])[0]) || 0) * x.qty), 0);
  return <CartContext.Provider value={{ items, add, remove, setQty, clear, count, total }}>{children}</CartContext.Provider>;
}
export const useCart = () => useContext(CartContext);