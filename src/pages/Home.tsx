import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { User, LayoutGrid, SquareStack, Coins, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import ToyCard from "@/components/ToyCard";
import ToyFeedCard from "@/components/ToyFeedCard";
import { playRetroHappySound } from "@/lib/soundEffects";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { NewListingsBanner } from "@/components/NewListingsBanner";
import { useQueryClient } from "@tanstack/react-query";
import ProductTour from "@/components/ProductTour";
import { useProductTour } from "@/hooks/useProductTour";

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

// Coins Display Component
const CoinsDisplay = () => {
  const { user } = useAuth();
  
  const { data: profile } = useQuery({
    queryKey: ['profile-coins', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('coins')
        .eq('id', user!.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  if (!profile) return null;

  return (
    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-yellow-400 text-yellow-900 px-1.5 py-0.5 rounded-full border-2 border-white shadow-lg z-10">
      <Coins className="w-3 h-3" />
      <span className="text-[10px] font-bold">{profile.coins}</span>
    </div>
  );
};

const Home = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { location: userLocation, request: requestLocation } = useUserLocation();
  const { hasCompletedOnboarding } = useOnboarding();
  const queryClient = useQueryClient();
  
  // New listings counter
  const [newListingsCount, setNewListingsCount] = useState(0);
  
  // View mode state (grid or feed)
  const [viewMode, setViewMode] = useState<'grid' | 'feed'>(() => {
    const saved = localStorage.getItem('homeViewMode');
    if (saved) {
      return saved as 'grid' | 'feed';
    }
    // Auto-detect: Grid for tablet/desktop (>= 640px), Feed for mobile
    return window.innerWidth >= 640 ? 'grid' : 'feed';
  });
  
  const { shouldShowTour, setShouldShowTour, markTourSeen } = useProductTour();

  // Save view mode preference
  const toggleViewMode = () => {
    const newMode = viewMode === 'grid' ? 'feed' : 'grid';
    setViewMode(newMode);
    localStorage.setItem('homeViewMode', newMode);
  };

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

  // Setup realtime subscription for new listings
  useEffect(() => {
    const channel = supabase
      .channel('home-listings-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'listings',
          filter: 'status=eq.active'
        },
        () => {
          setNewListingsCount(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Refresh listings handler
  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['home-listings'] });
    setNewListingsCount(0);
    playRetroHappySound();
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {shouldShowTour && (
        <ProductTour 
          onComplete={() => {
            markTourSeen();
            setShouldShowTour(false);
          }} 
        />
      )}
      
      {/* New Listings Banner */}
      <NewListingsBanner count={newListingsCount} onRefresh={handleRefresh} />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b flex items-center justify-between p-6 pb-4 shadow-sm">
        <div className="flex items-center">
          <Logo />
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle Button */}
          <button 
            className="text-accent group relative"
            onClick={toggleViewMode}
          >
            {viewMode === 'grid' ? (
              <SquareStack 
                className="w-9 h-9 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" 
                strokeWidth={2} 
              />
            ) : (
              <LayoutGrid 
                className="w-9 h-9 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" 
                strokeWidth={2} 
              />
            )}
          </button>
          
          {/* Profile Button with Coins Badge */}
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
            
            {/* Coins Badge */}
            {user && (
              <CoinsDisplay />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow" style={{ paddingLeft: '5px', paddingRight: '5px' }}>
        {!userLocation && (
          <button
            onClick={requestLocation}
            className="mx-auto mb-3 flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary transition-all active:scale-[0.97]"
          >
            <MapPin className="w-4 h-4" /> Vis leker nær meg
          </button>
        )}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 transition-all duration-300">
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
              <p className="col-span-2 sm:col-span-3 md:col-span-4 lg:col-span-5 xl:col-span-6 text-center text-muted-foreground py-8">
                Ingen leker tilgjengelig
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-6 mx-auto transition-all duration-300" style={{ width: '99%', maxWidth: '100%' }}>
            {listings.length > 0 ? (
              listings.map((listing: any) => (
                <ToyFeedCard
                  key={listing.id} 
                  listing={listing}
                  onClick={() => navigate(`/listing/${listing.id}`)}
                  userLocation={userLocation}
                />
              ))
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Ingen leker tilgjengelig
              </p>
            )}
          </div>
        )}
      </main>

    </div>
  );
};

export default Home;
