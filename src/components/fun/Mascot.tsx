import { motion, useReducedMotion } from "framer-motion";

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
 * "Bamse" – Lekebytte's teddy mascot. Pure SVG so it is crisp at any size,
 * works offline in the iOS app and follows the theme with no image downloads.
 */
export function Mascot({ size = 120, mood = "happy", float = true, className, title = "Bamse" }: Props) {
  const reduce = useReducedMotion();
  const fur = "#E9A15B";
  const furDark = "#C97E3A";
  const inner = "#F8D9B0";
  const ink = "#3B2418";

  return (
    <motion.div
      className={className}
      style={{ width: size, height: size, display: "inline-block" }}
      animate={float && !reduce ? { y: [0, -6, 0] } : undefined}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={title}>
        {/* shadow */}
        <ellipse cx="100" cy="188" rx="46" ry="7" fill="#101830" opacity="0.08" />
        {/* body */}
        <path d="M52 150c0-30 22-48 48-48s48 18 48 48v14c0 12-10 20-22 20H74c-12 0-22-8-22-20z" fill={fur} />
        <ellipse cx="100" cy="152" rx="26" ry="24" fill={inner} />
        {/* feet */}
        <ellipse cx="74" cy="182" rx="17" ry="9" fill={furDark} />
        <ellipse cx="126" cy="182" rx="17" ry="9" fill={furDark} />
        {/* left arm */}
        <ellipse cx="54" cy="140" rx="12" ry="20" fill={furDark} transform="rotate(18 54 140)" />
        {/* right arm (waves) */}
        <motion.g
          style={{ transformOrigin: "142px 128px" }}
          animate={mood === "wave" && !reduce ? { rotate: [0, -28, 0, -28, 0] } : { rotate: 0 }}
          transition={{ duration: 1.6, repeat: mood === "wave" ? Infinity : 0, repeatDelay: 0.8 }}
        >
          {mood === "wave" || mood === "wow" ? (
            <ellipse cx="156" cy="108" rx="12" ry="21" fill={furDark} transform="rotate(-35 156 108)" />
          ) : (
            <ellipse cx="146" cy="140" rx="12" ry="20" fill={furDark} transform="rotate(-18 146 140)" />
          )}
        </motion.g>
        {/* ears */}
        <circle cx="58" cy="42" r="20" fill={fur} />
        <circle cx="58" cy="42" r="10" fill={inner} />
        <circle cx="142" cy="42" r="20" fill={fur} />
        <circle cx="142" cy="42" r="10" fill={inner} />
        {/* head */}
        <circle cx="100" cy="72" r="50" fill={fur} />
        {/* snout */}
        <ellipse cx="100" cy="88" rx="24" ry="18" fill={inner} />
        <ellipse cx="100" cy="80" rx="8" ry="6" fill={ink} />
        {/* mouth */}
        {mood === "wow" ? (
          <ellipse cx="100" cy="96" rx="6" ry="7" fill={ink} />
        ) : (
          <path d="M90 92c4 7 16 7 20 0" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" />
        )}
        {/* cheeks */}
        <circle cx="70" cy="86" r="8" fill="#FF8F7A" opacity="0.55" />
        <circle cx="130" cy="86" r="8" fill="#FF8F7A" opacity="0.55" />
        {/* eyes (blink) */}
        <motion.g
          style={{ transformOrigin: "100px 64px" }}
          animate={reduce ? undefined : { scaleY: [1, 1, 0.1, 1] }}
          transition={{ duration: 4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        >
          <circle cx="80" cy="64" r="7" fill={ink} />
          {mood === "wink" ? (
            <path d="M113 64h14" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          ) : (
            <circle cx="120" cy="64" r="7" fill={ink} />
          )}
          <circle cx="82.5" cy="61.5" r="2.2" fill="#fff" />
          {mood !== "wink" && <circle cx="122.5" cy="61.5" r="2.2" fill="#fff" />}
        </motion.g>
        {/* bow tie in brand blue */}
        <path d="M100 112l-16-9v18zM100 112l16-9v18z" fill="hsl(var(--primary))" />
        <circle cx="100" cy="112" r="5" fill="hsl(var(--primary))" />
      </svg>
    </motion.div>
  );
}
