import { requireLogin } from "@/lib/loginPrompt";
import { useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Home, Search, Layers, ArrowLeftRight, UserRound } from "lucide-react";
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
      const { count, error } = await supabase
        .from('offers')
        .select('*', { count: 'exact', head: true })
        .eq('to_user_id', user.id)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString());

      if (error) throw error;
      return count || 0;
    },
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
    { to: "/sveip", icon: Layers, label: "Sveip", tourId: "likes-button", requiresAuth: false, badge: undefined },
    { to: "/offers", icon: ArrowLeftRight, label: "Bytter", badge: offerCount, tourId: "offers-button", requiresAuth: true },
    { to: "/my-listings", icon: UserRound, label: "Meg", badge: messageCount, tourId: "home-button", requiresAuth: true },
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
      className={({ isActive }) => cn("app-tab transition-colors active:scale-90", isActive ? "app-tab-active text-primary" : "text-muted-foreground/70")}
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
            <Badge className="absolute -top-1.5 -right-2.5 h-[18px] min-w-[18px] px-1 flex items-center justify-center text-[10px] font-bold bg-[#FF4D6D] text-white border-2 border-card hover:bg-[#FF4D6D]">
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
        {navItems.map(renderTab)}
      </nav>
    </footer>
  );
};

export default BottomNav;
