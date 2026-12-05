import { cn } from "@/lib/utils";

/**
 * Glossy 3D PNG icons (Microsoft Fluent Emoji 3D, MIT licence – see
 * public/icons3d/LICENSE-fluentui-emoji.txt). Served from /icons3d so they
 * work offline in the iOS app.
 */
export type Icon3DName =
  | "teddy" | "cards" | "dice" | "puzzle" | "books" | "dolls" | "car" | "gamepad" | "ball" | "music"
  | "phone" | "tshirt" | "rocket" | "train" | "dino" | "palette" | "yoyo" | "kite" | "camera"
  | "scissors" | "rainbow" | "sparkles" | "picture" | "pencil" | "star" | "glowstar" | "pin"
  | "search" | "handshake" | "heart" | "party" | "wand" | "coin" | "gift" | "robot" | "smile"
  | "thumbsup" | "okhand" | "wrench" | "swap" | "wave" | "package";

type Props = {
  name: Icon3DName;
  size?: number;
  className?: string;
  /** Leave empty for decorative icons (default). */
  alt?: string;
};

export function Icon3D({ name, size = 32, className, alt = "" }: Props) {
  return (
    <img
      src={`/icons3d/${name}.png`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("inline-block select-none object-contain drop-shadow-[0_4px_6px_rgba(16,24,48,0.12)]", className)}
      style={{ width: size, height: size }}
    />
  );
}

/** Category name (from the categories table) → 3D icon. */
const CATEGORY_ICONS: Record<string, Icon3DName> = {
  leker: "teddy",
  kort: "cards",
  brettspill: "dice",
  puslespill: "puzzle",
  bøker: "books",
  boker: "books",
  dukker: "dolls",
  biler: "car",
  videospill: "gamepad",
  sport: "ball",
  musikk: "music",
  elektronikk: "phone",
  klær: "tshirt",
  klaer: "tshirt",
};

/** Old emoji (e.g. stored in the database) → 3D icon. */
const EMOJI_ICONS: Record<string, Icon3DName> = {
  "🧸": "teddy", "🃏": "cards", "🎲": "dice", "🧩": "puzzle", "📚": "books", "👗": "dolls",
  "🚗": "car", "🎮": "gamepad", "⚽": "ball", "🎵": "music", "📱": "phone", "👕": "tshirt",
  "🌟": "glowstar", "😊": "smile", "👍": "thumbsup", "👌": "okhand", "🔧": "wrench",
  "⭐": "star", "📸": "camera", "📍": "pin", "✏️": "pencil", "🚀": "rocket", "🎉": "party",
};

export function categoryIcon(name?: string | null, emoji?: string | null): Icon3DName {
  const key = (name || "").trim().toLowerCase();
  return CATEGORY_ICONS[key] || (emoji && EMOJI_ICONS[emoji]) || "teddy";
}

export function emojiIcon(emoji?: string | null, fallback: Icon3DName = "star"): Icon3DName {
  return (emoji && EMOJI_ICONS[emoji]) || fallback;
}
