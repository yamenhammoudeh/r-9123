import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Home, Search, MessageCircle, User, Plus } from "lucide-react";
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

  // Spinning animation every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setShouldSpin(true);
      setTimeout(() => setShouldSpin(false), 1000);
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { to: "/", icon: Home, label: "Hjem" },
    { to: "/search", icon: Search, label: "Søk" },
    { to: "/offers", icon: MessageCircle, label: "Bytter", badge: offerCount },
    { to: "/messages", icon: MessageCircle, label: "Chat" },
  ];

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-10 w-full rounded-t-2xl bg-white/80 p-4 backdrop-blur-sm">
      <nav className="flex justify-around items-end relative">
        {navItems.slice(0, 2).map((item) => (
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
        
        {/* Central Add Button */}
        <button
          onClick={() => {
            if (!user) {
              toast.error("Du må logge inn eller registrere deg for å legge til leker");
              navigate('/auth');
              return;
            }
            navigate('/add');
          }}
          className="group relative -mt-8 overflow-hidden rounded-full"
        >
          {/* Glowing ring animation */}
          <div className="absolute inset-0 bg-gradient-to-r from-amber-400 via-pink-400 to-purple-400 rounded-full blur-xl opacity-50 group-hover:opacity-70 animate-pulse"></div>
          
          {/* Glass button with spinning animation */}
          <div 
            className={`relative flex items-center justify-center w-16 h-16 rounded-full shadow-2xl border-4 border-white/40 backdrop-blur-xl transition-all duration-1000 overflow-hidden ${
              shouldSpin ? 'rotate-[360deg]' : 'rotate-0'
            } group-hover:scale-110 group-active:scale-95`}
            style={{
              background: 'radial-gradient(circle at center, rgba(251, 191, 36, 0.95) 0%, rgba(236, 72, 153, 0.95) 50%, rgba(168, 85, 247, 0.95) 100%)',
              boxShadow: '0 8px 32px rgba(251, 191, 36, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.4), inset 0 -2px 4px rgba(0, 0, 0, 0.2)',
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          >
            {/* Inner glow */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/25 to-transparent pointer-events-none"></div>
            <Plus className={`relative z-10 w-8 h-8 text-white drop-shadow-lg transition-transform duration-300 ${shouldSpin ? 'rotate-90' : 'rotate-0'}`} strokeWidth={3} />
          </div>
        </button>

        {navItems.slice(2).map((item) => (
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
