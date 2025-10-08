import { NavLink } from "react-router-dom";
import { Home, Search, MessageCircle, User } from "lucide-react";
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
    { to: "/", icon: Home, label: "Hjem" },
    { to: "/search", icon: Search, label: "Søk" },
    { to: "/offers", icon: MessageCircle, label: "Bytter", badge: offerCount },
    { to: "/messages", icon: MessageCircle, label: "Chat" },
  ];

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-10 w-full rounded-t-2xl bg-white/80 p-4 backdrop-blur-sm">
      <nav className="flex justify-around">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center transition-colors",
                isActive ? "text-primary" : "text-gray-400"
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <item.icon className="w-7 h-7" strokeWidth={isActive ? 2.5 : 2} />
                  {item.badge && item.badge > 0 && (
                    <Badge 
                      className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs bg-[hsl(var(--offer-decline))] text-white border-2 border-white"
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </Badge>
                  )}
                </div>
                <span className={cn("text-xs mt-0.5", isActive && "font-bold")}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </footer>
  );
};

export default BottomNav;
