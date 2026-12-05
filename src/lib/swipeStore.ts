import { supabase } from "@/integrations/supabase/client";

/**
 * Swipe state kept on the device: which toys were already shown this round,
 * and (for guests) which toys were liked. Logged-in likes go to `favorites`.
 */
const SEEN = "lekebytte-swipe-seen";
const GUEST_LIKES = "lekebytte-guest-likes";
export const LIKES_CHANGED = "lekebytte:likes-changed";

const read = (k: string): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const write = (k: string, v: string[]) => {
  try {
    localStorage.setItem(k, JSON.stringify(v.slice(-2000)));
  } catch {
    /* storage full / private mode */
  }
};

export const getSeen = () => new Set(read(SEEN));
export const markSeen = (id: string) => write(SEEN, [...read(SEEN).filter((x) => x !== id), id]);
export const unmarkSeen = (id: string) => write(SEEN, read(SEEN).filter((x) => x !== id));
export const resetSeen = () => write(SEEN, []);

export const getGuestLikes = () => read(GUEST_LIKES);

export async function likeToy(listingId: string, userId?: string | null) {
  if (userId) {
    const { error } = await supabase.from("favorites").insert({ user_id: userId, listing_id: listingId });
    if (error && error.code !== "23505") throw error; // 23505 = already liked
  } else {
    write(GUEST_LIKES, [...read(GUEST_LIKES).filter((x) => x !== listingId), listingId]);
  }
  window.dispatchEvent(new Event(LIKES_CHANGED));
}

export async function unlikeToy(listingId: string, userId?: string | null) {
  if (userId) {
    await supabase.from("favorites").delete().eq("user_id", userId).eq("listing_id", listingId);
  } else {
    write(GUEST_LIKES, read(GUEST_LIKES).filter((x) => x !== listingId));
  }
  window.dispatchEvent(new Event(LIKES_CHANGED));
}

/** Move a guest's likes into their account after they log in. */
export async function syncGuestLikes(userId: string) {
  const ids = read(GUEST_LIKES);
  if (!ids.length) return;
  await supabase
    .from("favorites")
    .upsert(ids.map((listing_id) => ({ user_id: userId, listing_id })), { onConflict: "user_id,listing_id", ignoreDuplicates: true });
  write(GUEST_LIKES, []);
  window.dispatchEvent(new Event(LIKES_CHANGED));
}

export type SwipeToy = {
  id: string;
  title: string;
  images: string[] | null;
  listing_type: string | null;
  condition: string | null;
  location: string | null;
  price: number | null;
  user_id: string;
  profiles?: { full_name?: string | null; avatar_url?: string | null } | null;
};

export const TOY_SELECT = "id,title,images,listing_type,condition,location,price,user_id,profiles:user_id(full_name,avatar_url)";

/** Liked toys for the current user (account) or guest (device). */
export async function fetchLikedToys(userId?: string | null): Promise<SwipeToy[]> {
  if (userId) {
    const { data, error } = await supabase
      .from("favorites")
      .select(`created_at, listings(${TOY_SELECT}, status)`)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || [])
      .map((r: any) => r.listings)
      .filter((l: any) => l && l.status === "active") as SwipeToy[];
  }
  const ids = getGuestLikes();
  if (!ids.length) return [];
  const { data, error } = await supabase.from("listings").select(TOY_SELECT).in("id", ids).eq("status", "active");
  if (error) throw error;
  return (data || []) as unknown as SwipeToy[];
}
