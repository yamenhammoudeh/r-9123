import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#3462F6", "#FFDA62", "#81B5F1", "#FF8F7A", "#7AD8A8", "#B79CFF", "#FFB347"];
const SHAPES = ["circle", "square", "strip"] as const;

/** Colourful confetti burst that falls once. Purely decorative. */
export function Confetti({ pieces = 70, duration = 2.8 }: { pieces?: number; duration?: number }) {
  const reduce = useReducedMotion();
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        drift: (Math.random() - 0.5) * 160,
        delay: Math.random() * 0.4,
        rotate: Math.random() * 720 - 360,
        color: COLORS[i % COLORS.length],
        shape: SHAPES[i % SHAPES.length],
        size: 8 + Math.random() * 8,
      })),
    [pieces],
  );
  if (reduce) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[120] overflow-hidden">
      {items.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0 block"
          style={{
            left: `${p.x}%`,
            width: p.shape === "strip" ? p.size / 2 : p.size,
            height: p.shape === "strip" ? p.size * 1.8 : p.size,
            background: p.color,
            borderRadius: p.shape === "circle" ? 999 : 3,
          }}
          initial={{ y: -40, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", x: p.drift, rotate: p.rotate, opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: duration + Math.random(), delay: p.delay, ease: [0.2, 0.6, 0.4, 1] }}
        />
      ))}
    </div>
  );
}
