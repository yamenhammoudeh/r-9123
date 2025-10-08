import { NavLink } from "react-router-dom";
import { Home, Search, PlusCircle, MessageCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Badge } from "./ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

const BottomNav = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  // Count pending offers expiring within 24 hours
  const { data: offerCount, refetch } = useQuery({
    queryKey: ['pending-offers-count', user?.id],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('offers')
        .select('*', { count: 'exact', head: true })
        .eq('to_user_id', user!.id)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString());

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
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, refetch]);

  const navItems = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/search", icon: Search, label: t("search") },
    { to: "/add", icon: PlusCircle, label: t("add"), isPrimary: true },
    { to: "/offers", icon: MessageCircle, label: "Tilbud", badge: offerCount },
    { to: "/profile", icon: User, label: t("profile") },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-area-bottom shadow-lg">
      <div className="flex items-center justify-around h-16 max-w-screen-xl mx-auto px-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "relative flex flex-col items-center justify-center min-w-[44px] min-h-[44px] p-2 rounded-xl transition-all duration-200",
                item.isPrimary
                  ? "bg-primary text-primary-foreground -mt-6 shadow-lg scale-110 hover:scale-115"
                  : isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <item.icon
                    className={cn(
                      "transition-all duration-200",
                      item.isPrimary ? "w-7 h-7" : "w-6 h-6"
                    )}
                    strokeWidth={isActive || item.isPrimary ? 2.5 : 2}
                  />
                  {item.badge && item.badge > 0 && (
                    <Badge 
                      className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs bg-[hsl(var(--offer-decline))] text-white border-2 border-white"
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </Badge>
                  )}
                </div>
                <span
                  className={cn(
                    "text-xs mt-0.5 font-medium",
                    item.isPrimary && "text-primary-foreground"
                  )}
                >
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
