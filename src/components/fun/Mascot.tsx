import { motion, useReducedMotion } from "framer-motion";
import { Icon3D } from "./Icon3D";

export type MascotMood = "happy" | "wave" | "wow" | "wink";

type Props = {
  size?: number;
  mood?: MascotMood;
  /** Gentle floating animation */
  float?: boolean;
  className?: string;
  title?: string;
};

/**
 * "Bamse" – Lekebytte's teddy mascot, a glossy 3D teddy with a small animated
 * companion icon for the mood (waving hand, sparkles, heart).
 */
export function Mascot({ size = 120, mood = "happy", float = true, className, title = "Bamse" }: Props) {
  const reduce = useReducedMotion();
  const badge = Math.round(size * 0.38);

  return (
    <motion.div
      className={className}
      role="img"
      aria-label={title}
      style={{ width: size, height: size, position: "relative", display: "inline-block" }}
      animate={float && !reduce ? { y: [0, -6, 0] } : undefined}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <motion.div
        animate={reduce ? undefined : { rotate: [-2, 2, -2] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        style={{ width: size, height: size }}
      >
        <Icon3D name="teddy" size={size} className="drop-shadow-[0_10px_14px_rgba(16,24,48,0.18)]" />
      </motion.div>
      {mood !== "happy" && (
        <motion.span
          className="absolute"
          style={{ right: -badge * 0.15, top: -badge * 0.1, transformOrigin: "30% 90%" }}
          initial={{ scale: 0 }}
          animate={
            reduce
              ? { scale: 1 }
              : mood === "wave"
                ? { scale: 1, rotate: [0, -22, 8, -22, 0] }
                : { scale: [1, 1.15, 1] }
          }
          transition={{ duration: mood === "wave" ? 1.6 : 1.4, repeat: Infinity, repeatDelay: 0.6 }}
        >
          <Icon3D name={mood === "wave" ? "wave" : mood === "wow" ? "sparkles" : "heart"} size={badge} />
        </motion.span>
      )}
    </motion.div>
  );
}
