import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { User } from "lucide-react";
import { Button } from "@/components/ui/button";
import ToyCard from "@/components/ToyCard";
import { playRetroHappySound } from "@/lib/soundEffects";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useEffect } from "react";

const Logo = () => {
  const { data: logoUrl } = useQuery({
    queryKey: ['site-logo'],
    queryFn: async (): Promise<string | null> => {
      try {
        const result = await supabase
          .from('admin_settings' as any)
          .select('setting_value')
          .eq('setting_key', 'logo_url')
          .maybeSingle();
        
        if ('error' in result && result.error) return null;
        if (!('data' in result) || !result.data) return null;
        
        return (result.data as any).setting_value as string;
      } catch {
        return null;
      }
    },
  });

  if (!logoUrl) return null;

  return (
    <img 
      src={logoUrl} 
      alt="Logo" 
      className="h-12 object-contain" 
    />
  );
};

const Home = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { location: userLocation } = useUserLocation();
  const { hasCompletedOnboarding } = useOnboarding();

  // Redirect to onboarding if first time visit
  useEffect(() => {
    if (!hasCompletedOnboarding) {
      navigate('/onboarding');
    }
  }, [hasCompletedOnboarding, navigate]);

  // Fetch listings (active listings only)
  const { data: listings = [] } = useQuery({
    queryKey: ['home-listings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(12);
      
      if (error) throw error;
      return data;
    }
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="flex items-center justify-between p-6 pb-8">
        <div className="flex flex-col items-center gap-1">
          <Logo />
          <h1 className="font-display text-xs text-primary">
            {user ? 'Mine Leker' : 'Lekebytte'}
          </h1>
        </div>
        <button 
          className="text-accent group relative"
          onClick={() => navigate(user ? '/profile' : '/auth')}
        >
          <User 
            className="w-9 h-9 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12 animate-pulse" 
            strokeWidth={2} 
          />
          {/* Animated ring effect */}
          <span className="absolute inset-0 rounded-full border-2 border-accent animate-ping opacity-75"></span>
          <span className="absolute inset-0 rounded-full bg-accent/20 animate-pulse"></span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-grow px-6">
        <div className="grid grid-cols-2 gap-4">
          {listings.length > 0 ? (
            listings.map((listing: any) => (
              <ToyCard 
                key={listing.id} 
                listing={listing}
                onClick={() => navigate(`/listing/${listing.id}`)}
                userLocation={userLocation}
              />
            ))
          ) : (
            <p className="col-span-2 text-center text-muted-foreground py-8">
              Ingen leker tilgjengelig
            </p>
          )}
        </div>
      </main>

    </div>
  );
};

export default Home;
