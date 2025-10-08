import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Coins, Sparkles, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ToyCard from "@/components/ToyCard";
import { categories } from "@/data/demoListings";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const Home = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // Fetch user profile for coins
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user!.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Fetch nearby listings (active listings only)
  const { data: nearbyListings = [] } = useQuery({
    queryKey: ['nearby-listings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(4);
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch trending listings
  const { data: trendingListings = [] } = useQuery({
    queryKey: ['trending-listings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(8);
      
      if (error) throw error;
      return data;
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white pb-20">
      {/* Header with Coins */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold">ToySwap</h1>
            <p className="text-sm opacity-90">Hei, {profile?.full_name || 'der'}! 👋</p>
          </div>
          <div 
            className="bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 flex items-center gap-2 cursor-pointer hover:bg-white/30 transition-colors"
            onClick={() => navigate('/profile')}
          >
            <Coins className="w-5 h-5 text-yellow-300" />
            <span className="font-bold text-lg">{profile?.coins || 0}</span>
          </div>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="px-6 -mt-4">
        <Card className="bg-gradient-to-r from-purple-500 to-pink-500 text-white p-6 border-none shadow-xl">
          <div className="flex items-start gap-3">
            <Sparkles className="w-8 h-8 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-xl font-bold mb-2">{t("welcome")}</h2>
              <p className="text-sm opacity-95">{t("subtitle")}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Safety Tip */}
      <div className="px-6 mt-4">
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-2xl p-4">
          <p className="text-sm text-yellow-900 font-medium">{t("safetyTip")}</p>
        </div>
      </div>

      {/* Categories */}
      <div className="px-6 mt-6">
        <h3 className="font-bold text-lg mb-3">{t("categories")}</h3>
        <ScrollArea className="w-full">
          <div className="flex gap-2 pb-2">
            {categories.map((category) => (
              <Badge
                key={category.id}
                variant="secondary"
                className="px-4 py-2 text-sm whitespace-nowrap cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                onClick={() => navigate(`/search?category=${category.id}`)}
              >
                <span className="mr-1.5">{category.emoji}</span>
                {category.name}
              </Badge>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Near You Section */}
      <div className="px-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{t("nearYou")}</h3>
          <Button variant="ghost" size="sm" className="text-primary" onClick={() => navigate('/search')}>
            {t("seeAll")}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {nearbyListings.length > 0 ? (
            nearbyListings.map((listing: any) => (
              <ToyCard key={listing.id} listing={listing} onClick={() => navigate(`/listing/${listing.id}`)} />
            ))
          ) : (
            <p className="col-span-2 text-center text-muted-foreground py-8">
              Ingen annonser tilgjengelig
            </p>
          )}
        </div>
      </div>

      {/* Trending Today */}
      <div className="px-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{t("trendingToday")}</h3>
          <Button variant="ghost" size="sm" className="text-primary" onClick={() => navigate('/search')}>
            {t("seeAll")}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
        <ScrollArea className="w-full">
          <div className="flex gap-4 pb-2">
            {trendingListings.length > 0 ? (
              trendingListings.map((listing: any) => (
                <div key={listing.id} className="w-[160px] flex-shrink-0">
                  <ToyCard listing={listing} onClick={() => navigate(`/listing/${listing.id}`)} />
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground py-8">
                Ingen annonser tilgjengelig
              </p>
            )}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  );
};

export default Home;
