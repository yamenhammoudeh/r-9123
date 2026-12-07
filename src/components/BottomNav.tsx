import { requireLogin } from "@/lib/loginPrompt";
import { useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Home, Search, Plus, ArrowLeftRight, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "./ui/button";

const BottomNav = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // Count pending offers expiring within 24 hours
  const { data: offerCount, refetch } = useQuery({
    queryKey: ['pending-offers-count', user?.id],
    queryFn: async () => {
      if (!user) return 0;
      // Swaps waiting for MY action (same as "Din tur" on the Bytter page):
      // 1) requests to me that I have not answered, 2) accepted swaps with no meeting arranged yet.
      const [{ count: toAnswer }, { data: accepted }] = await Promise.all([
        supabase
          .from('offers')
          .select('id', { count: 'exact', head: true })
          .eq('to_user_id', user.id)
          .eq('status', 'pending')
          .gt('expires_at', new Date().toISOString()),
        supabase
          .from('offers')
          .select('id')
          .in('status', ['accepted', 'confirmed'])
          .or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`),
      ]);
      let toArrange = 0;
      const ids = (accepted || []).map((o) => o.id);
      if (ids.length) {
        const { data: meetings } = await supabase.from('exchange_meetings').select('offer_id').in('offer_id', ids);
        const done = new Set((meetings || []).map((m) => m.offer_id));
        toArrange = ids.filter((id) => !done.has(id)).length;
      }
      return (toAnswer || 0) + toArrange;
    },
    refetchInterval: 30_000,
    enabled: !!user
  });

  // Count unread message notifications
  const { data: messageCount, refetch: refetchMessages } = useQuery({
    queryKey: ['unread-messages-count', user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('type', 'message')
        .eq('read', false);

      if (error) throw error;
      return count || 0;
    },
    enabled: !!user
  });

  // Subscribe to new offers
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`offers-badge:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'offers',
          filter: `to_user_id=eq.${user.id}`
        },
        () => {
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'offers',
          filter: `to_user_id=eq.${user.id}`
        },
        () => {
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          refetchMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, refetch, refetchMessages]);

  const navItems = [
    { to: "/", icon: Home, label: "Hjem", tourId: "home-tab", requiresAuth: false, badge: undefined },
    { to: "/utforsk", icon: Search, label: "Leker", tourId: "search-button", requiresAuth: false, badge: undefined },
    { to: "/offers", icon: ArrowLeftRight, label: "Bytter", badge: offerCount, tourId: "offers-button", requiresAuth: true },
    { to: "/messages", icon: MessageCircle, label: "Meldinger", badge: messageCount, tourId: "messages-button", requiresAuth: true },
  ];

  const handleNavClick = (to: string, requiresAuth: boolean) => {
    if (requiresAuth && !user) {
      requireLogin("Logg inn for å fortsette", "Logg inn for å se lekene dine, byttene og meldingene dine.");
      return false;
    }
    return true;
  };

  const renderTab = (item: (typeof navItems)[number]) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === "/"}
      data-tour={item.tourId}
      onClick={(event) => {
        if (!handleNavClick(item.to, item.requiresAuth)) event.preventDefault();
      }}
      className={({ isActive }) => cn("app-tab transition-colors active:scale-90", isActive ? "app-tab-active text-[#0A9FE0]" : "text-muted-foreground/70")}
      aria-label={item.label}
    >
      {({ isActive }) => (
        <span className="flex flex-col items-center gap-0.5">
        <span className="relative grid place-items-center">
          <item.icon
            className={cn("h-7 w-7 transition-transform", isActive && "scale-110")}
            strokeWidth={isActive ? 2.4 : 1.9}
            fill="none"
          />
          {item.badge !== undefined && item.badge > 0 && (
            <Badge className="absolute -top-2 -right-3 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-card bg-[#E41E3F] px-1 text-[11px] font-bold leading-none text-white tabular-nums hover:bg-[#E41E3F]">
              {item.badge > 9 ? "9+" : item.badge}
            </Badge>
          )}
        </span>
          <span className={cn("text-[11px] leading-none", isActive ? "font-extrabold" : "font-medium")}>{item.label}</span>
        </span>
      )}
    </NavLink>
  );

  return (
    <footer className="app-tab-bar fixed bottom-0 inset-x-0 z-30">
      <nav aria-label="Hovedmeny" className="app-tab-items">
        {navItems.slice(0, 2).map(renderTab)}
        {/* Big friendly + in the middle: add a toy */}
        <div className="flex justify-center">
          <motion.button
            type="button"
            data-tour="add-button"
            aria-label="Legg ut en leke"
            onClick={() => navigate("/add")}
            whileTap={{ scale: 0.86, rotate: 90 }}
            whileHover={{ scale: 1.06 }}
            initial={{ y: 30, scale: 0.6, opacity: 0 }}
            animate={{ y: -14, scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="app-add-control grid h-[62px] w-[62px] place-items-center rounded-full bg-gradient-to-br from-[#2BBEF5] to-[#0A9FE0] text-white shadow-[0_10px_24px_-6px_rgba(10,159,224,0.6)] ring-4 ring-card"
          >
            <motion.span animate={{ rotate: [0, 0, 8, -8, 0] }} transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3 }}>
              <Plus className="h-8 w-8" strokeWidth={3} />
            </motion.span>
          </motion.button>
        </div>
        {navItems.slice(2).map(renderTab)}
      </nav>
    </footer>
  );
};

export default BottomNav;
