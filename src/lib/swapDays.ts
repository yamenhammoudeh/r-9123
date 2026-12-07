import { supabase } from "@/integrations/supabase/client";

/** The new tables are not in the generated types yet. */
export const sdb = supabase as any;

export type SchoolAccount = { user_id: string; school_name: string; school_address: string | null; contact_name: string | null; contact_role: string | null; verified: boolean };
export type SwapDayStats = { toys: number; swapped: number; members: number; posters: number; views: number; value: number; categories: Record<string, number> };
export type SwapDay = {
  id: string; organizer_id: string; school_name: string; title: string; description: string | null;
  audience: "school" | "class"; class_name: string | null; event_date: string; ends_at: string;
  join_code: string; closed_at: string | null; stats: SwapDayStats | null; created_at: string;
};

/** Public web address, also inside the phone app (capacitor://localhost is not shareable). */
export const SITE = "https://app.lekebytte.no";
export const swapDayUrl = (code: string) => `${SITE}/byttedag/${code}`;

// No 0/O/1/I so codes are easy to read aloud and type.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newJoinCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join("");

export const isOver = (d: Pick<SwapDay, "ends_at" | "closed_at">) => !!d.closed_at || new Date(d.ends_at).getTime() <= Date.now();

/** Read a code from a scanned QR or typed text: accepts the full link or the bare code. */
export const parseJoinCode = (text: string) => {
  const m = text.trim().toUpperCase().match(/BYTTEDAG\/([A-Z0-9]{4,10})/) || text.trim().toUpperCase().match(/^([A-Z0-9]{4,10})$/);
  return m ? m[1] : null;
};

/** Freeze stats and deactivate toys of days that have ended (safe to call often). */
export const closeEndedSwapDays = () => sdb.rpc("close_ended_swap_days").then(() => undefined, () => undefined);

/**
 * Rough environmental estimate per reused toy, shown as "ca." with the assumption on the page.
 * A typical plastic toy weighs about 0.5 kg and producing new plastic toys emits several kg CO2e per kg.
 */
export const CO2_PER_TOY_KG = 3;
export const WASTE_PER_TOY_KG = 0.5;
