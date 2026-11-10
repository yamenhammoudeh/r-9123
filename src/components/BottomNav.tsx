import { requireLogin } from "@/lib/loginPrompt";
import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Home, Search, MessageCircle, User, Plus, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Badge } from "./ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const BottomNav = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shouldSpin, setShouldSpin] = useState(false);
  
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

  // Count unread message notifications
  const { data: messageCount, refetch: refetchMessages } = useQuery({
    queryKey: ['unread-messages-count', user?.id],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user!.id)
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

  // Spinning animation every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setShouldSpin(true);
      setTimeout(() => setShouldSpin(false), 1000);
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { to: "/my-listings", icon: Home, label: "Mine leker", tourId: "home-button", requiresAuth: true },
    { to: "/", icon: Search, label: "Søk", tourId: "search-button", requiresAuth: false },
    { to: "/offers", icon: ArrowLeftRight, label: "Bytter", badge: offerCount, tourId: "offers-button", requiresAuth: true },
    { to: "/messages", icon: MessageCircle, label: "Chat", badge: messageCount, tourId: "messages-button", requiresAuth: true },
  ];

  const handleNavClick = (to: string, requiresAuth: boolean) => {
    if (requiresAuth && !user) {
      requireLogin("Logg inn for å fortsette", "Logg inn for å se lekene dine, byttene og meldingene dine.");
      return false;
    }
    return true;
  };

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-10 w-full rounded-t-2xl bg-white/80 p-2 backdrop-blur-sm">
      <nav className="flex justify-around items-end relative">
        {navItems.slice(0, 2).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            data-tour={item.tourId}
            onClick={(e) => {
              if (!handleNavClick(item.to, item.requiresAuth)) {
                e.preventDefault();
              }
            }}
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
                  <item.icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <Badge 
                      className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-2 border-white"
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </Badge>
                  )}
                </div>
                <span className={cn("text-[10px] mt-0.5", isActive && "font-bold")}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
        
        {/* Central Add Button */}
        <button
          data-tour="add-button"
          onClick={() => {
            if (!user) {
              requireLogin("Legg ut din første leke", "Lag en konto for å legge ut leker og bytte med andre familier.");
              return;
            }
            navigate('/add');
          }}
          className="group relative -mt-6 overflow-hidden rounded-full"
        >
          {/* Glowing ring animation */}
          <div className="absolute inset-0 bg-primary rounded-full blur-lg opacity-40 group-hover:opacity-60 animate-pulse"></div>
          
          {/* Glass button with spinning animation */}
          <div 
            className={`relative flex items-center justify-center w-14 h-14 rounded-full shadow-2xl border-4 border-white/40 backdrop-blur-xl transition-all duration-1000 overflow-hidden ${
              shouldSpin ? 'rotate-[360deg]' : 'rotate-0'
            } group-hover:scale-110 group-active:scale-95 bg-primary`}
            style={{
              boxShadow: '0 6px 24px hsl(var(--primary) / 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.4), inset 0 -2px 4px rgba(0, 0, 0, 0.2)'
            }}
          >
            {/* Inner glow */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/25 to-transparent pointer-events-none"></div>
            <Plus className={`relative z-10 w-7 h-7 text-white drop-shadow-lg transition-transform duration-300 ${shouldSpin ? 'rotate-90' : 'rotate-0'}`} strokeWidth={3} />
          </div>
        </button>

        {navItems.slice(2).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            data-tour={item.tourId}
            onClick={(e) => {
              if (!handleNavClick(item.to, item.requiresAuth)) {
                e.preventDefault();
              }
            }}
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
                  <item.icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <Badge 
                      className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-2 border-white"
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </Badge>
                  )}
                </div>
                <span className={cn("text-[10px] mt-0.5", isActive && "font-bold")}>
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
