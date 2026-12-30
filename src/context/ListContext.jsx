import { createContext, useContext, useState, useEffect } from "react";

const ListContext = createContext(null);
const KEY = "kk_bulk_list";

export function ListProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const add = (product, qty = 1) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x._id === product._id);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + qty };
        return next;
      }
      return [...prev, { _id: product._id, name: product.name, slug: product.slug, image: product.images?.[0], moq: product.moq, qty }];
    });
  };

  const remove = (id) => setItems((prev) => prev.filter((x) => x._id !== id));
  const setQty = (id, qty) => setItems((prev) => prev.map((x) => x._id === id ? { ...x, qty: Math.max(1, Number(qty) || 1) } : x));
  const clear = () => setItems([]);

  const count = items.reduce((s, x) => s + x.qty, 0);

  return (
    <ListContext.Provider value={{ items, add, remove, setQty, clear, count }}>
      {children}
    </ListContext.Provider>
  );
}

export function useList() {
  const ctx = useContext(ListContext);
  if (!ctx) throw new Error("useList must be used within ListProvider");
  return ctx;
}