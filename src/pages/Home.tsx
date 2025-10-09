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
        <h1 className="font-display text-4xl text-primary">
          {user ? 'Mine Leker' : 'Lekebytte'}
        </h1>
        <button 
          className="text-accent"
          onClick={() => navigate(user ? '/profile' : '/auth')}
        >
          <User className="w-9 h-9" strokeWidth={2} />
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

      {/* Add Button */}
      {user && (
        <div className="fixed bottom-24 right-6">
          <Button
            onClick={() => {
              playRetroHappySound();
              navigate('/add');
            }}
            className="h-16 w-16 rounded-full bg-secondary text-white shadow-vibrant transition-transform active:scale-90 hover:scale-105 p-0"
          >
            <span className="text-5xl font-bold leading-none">+</span>
          </Button>
        </div>
      )}
    </div>
  );
};

export default Home;
