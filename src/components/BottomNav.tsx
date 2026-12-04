import { requireLogin } from "@/lib/loginPrompt";
import { useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Compass, MessageCircle, Plus, ArrowLeftRight, UserRound } from "lucide-react";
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
    { to: "/", icon: Compass, label: "Utforsk", tourId: "search-button", requiresAuth: false, badge: undefined },
    { to: "/offers", icon: ArrowLeftRight, label: "Bytter", badge: offerCount, tourId: "offers-button", requiresAuth: true },
    { to: "/messages", icon: MessageCircle, label: "Meldinger", badge: messageCount, tourId: "messages-button", requiresAuth: true },
    { to: "/my-listings", icon: UserRound, label: "Meg", tourId: "home-button", requiresAuth: true, badge: undefined },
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
      className={({ isActive }) => cn("app-tab transition-colors active:scale-95", isActive ? "app-tab-active text-primary" : "text-muted-foreground")}
    >
      {({ isActive }) => <>
        <span className="relative">
          <item.icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.5 : 1.8} />
          {item.badge !== undefined && item.badge > 0 && (
            <Badge className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 flex items-center justify-center text-[10px] font-bold bg-secondary text-secondary-foreground border-2 border-card hover:bg-secondary">
              {item.badge > 9 ? '9+' : item.badge}
            </Badge>
          )}
        </span>
        <span className={cn("text-[11px] leading-4", isActive ? "font-semibold" : "font-medium")}>{item.label}</span>
      </>}
    </NavLink>
  );

  return (
    <footer className="app-tab-bar fixed bottom-0 inset-x-0 z-30">
      <nav aria-label="Hovedmeny" className="app-tab-items">
        {navItems.slice(0, 2).map(renderTab)}
        <div className="flex justify-center">
          <Button
            size="icon"
            aria-label="Legg til leke"
            title="Legg til leke"
            data-tour="add-button"
            className="app-add-control h-14 w-14 -mt-5 rounded-full bg-primary text-secondary hover:bg-primary/90 border-4 border-background"
            onClick={() => {
              if (!user) {
                requireLogin("Legg ut din første leke", "Lag en konto for å legge ut leker og bytte med andre familier.");
                return;
              }
              navigate('/add');
            }}
          >
            <Plus className="h-7 w-7" strokeWidth={2.75} />
          </Button>
        </div>
        {navItems.slice(2).map(renderTab)}
      </nav>
    </footer>
  );
};

export default BottomNav;
