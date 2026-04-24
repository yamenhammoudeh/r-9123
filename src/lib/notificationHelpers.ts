import { supabase } from "@/integrations/supabase/client";

/**
 * Mark all unread notifications for a given entity as read for the current user.
 * Used when opening a specific offer or message thread so the badge clears.
 */
export async function markEntityNotificationsAsRead(
  userId: string,
  entityType: "offer" | "message" | "trade" | "listing",
  entityId: string
): Promise<void> {
  if (!userId || !entityId) return;
  try {
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", userId)
      .eq("entity_type", entityType)
      .eq("entity_id", entityId)
      .eq("read", false);
  } catch (err) {
    // Non-blocking: swallow errors so UX is never broken by a failed mark-read.
    console.error("[notifications] mark as read failed", err);
  }
}

/**
 * Pick a status color for a notification type / status.
 */
export function notificationStatusColor(type: string, status?: string): {
  edge: string; // tailwind border / bg class for the left edge strip
  iconBg: string;
  iconText: string;
} {
  const s = status || "";
  if (
    type.includes("accepted") ||
    type === "offer_status_accepted" ||
    type === "offer_status_completed" ||
    s === "accepted" ||
    s === "completed"
  ) {
    return {
      edge: "bg-green-500",
      iconBg: "bg-green-100",
      iconText: "text-green-600",
    };
  }
  if (
    type.includes("declined") ||
    type.includes("cancelled") ||
    type === "offer_status_declined" ||
    type === "offer_status_cancelled" ||
    s === "declined" ||
    s === "cancelled"
  ) {
    return {
      edge: "bg-red-500",
      iconBg: "bg-red-100",
      iconText: "text-red-600",
    };
  }
  if (
    type.includes("pending") ||
    type === "offer_new" ||
    type === "offer_status_countered" ||
    s === "pending" ||
    s === "countered"
  ) {
    return {
      edge: "bg-orange-500",
      iconBg: "bg-orange-100",
      iconText: "text-orange-600",
    };
  }
  return {
    edge: "bg-blue-500",
    iconBg: "bg-blue-100",
    iconText: "text-blue-600",
  };
}
