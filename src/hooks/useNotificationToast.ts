import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Subscribes to realtime notification inserts for the current user
 * and shows an Instagram/Facebook-style toast pop-up with product
 * thumbnail and a "View" action. Also invalidates relevant queries
 * so badges across the app update immediately.
 */
export function useNotificationToast() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`notifications-toast:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const n: any = payload.new;

          // Invalidate badge / list queries
          queryClient.invalidateQueries({ queryKey: ["unread-notifications"] });
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
          queryClient.invalidateQueries({ queryKey: ["pending-offers-count"] });
          queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
          queryClient.invalidateQueries({ queryKey: ["conversations"] });

          // Show toast pop-up
          toast(n.title || "Ny varsling", {
            description: n.message,
            duration: 6000,
            action: n.link_url
              ? {
                  label: "Se",
                  onClick: () => navigate(n.link_url),
                }
              : undefined,
            // Show product image as the toast icon when available
            icon: n.image_url ? (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              ({
                type: "img",
                props: {
                  src: n.image_url,
                  alt: "",
                  className:
                    "w-10 h-10 rounded-md object-cover flex-shrink-0",
                },
              } as any)
            ) : undefined,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, navigate, queryClient]);
}
