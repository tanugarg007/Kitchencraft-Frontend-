import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useMotionValue } from "framer-motion";

export default function Turntable({ products = [], onPick }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scrollRot = useTransform(scrollYProgress, [0, 1], [0, 360]);
  const dragRot = useMotionValue(0);
  const [rotation, setRotation] = useState(0);

  // Combine scroll + drag into a single rotation value
  const total = useTransform([scrollRot, dragRot], ([s, d]) => s + d);

  useEffect(() => {
    const unsub = total.on("change", (v) => setRotation(v));
    return () => unsub();
  }, [total]);

  const items = products.slice(0, 8);
  const n = items.length || 1;
  const radius = 150;

  // drag / swipe handlers
  const dragging = useRef(false);
  const startX = useRef(0);
  const startRot = useRef(0);
  const handlePointerDown = (e) => {
    dragging.current = true;
    startX.current = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    startRot.current = dragRot.get();
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!dragging.current) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    const delta = x - startX.current;
    dragRot.set(startRot.current + delta * 0.6);
  };
  const handlePointerUp = () => { dragging.current = false; };

  return (
    <div ref={ref} className="turntable-wrap">
      <div className="turntable-disc">
        <div className="turntable-vein" />
        <div
          className="turntable-ring"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: "pan-y" }}
        >
          {items.map((p, i) => {
            const base = (360 / n) * i;
            const angle = base + rotation;
            return (
              <button
                key={p._id || i}
                className="turntable-item"
                style={{ transform: `rotate(${angle}deg) translateX(${radius}px) rotate(${-angle}deg)` }}
                onClick={() => onPick?.(p)}
                type="button"
              >
                <img src={p.images?.[0]} alt={p.name} loading="lazy" />
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>
        <div className="turntable-center">
          <span>KitchenCraft</span>
        </div>
      </div>
      <p className="turntable-hint">Scroll or drag to rotate</p>
    </div>
  );
}