import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Search, ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<string>("newest");

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['search-listings', searchQuery, sortBy],
    queryFn: async () => {
      let query = supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active');

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/80 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => navigate('/')}
            className="flex h-10 w-10 items-center justify-center rounded-full text-foreground"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="font-display text-2xl text-primary">Søk Leker</h1>
          <button className="flex h-10 w-10 items-center justify-center rounded-full text-foreground">
            <Search className="w-6 h-6" />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="mt-4 flex space-x-2">
          <button className="flex items-center space-x-2 rounded-full bg-primary/10 py-2 px-4 text-sm font-semibold text-primary">
            <span>Pris</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <button className="flex items-center space-x-2 rounded-full bg-primary/10 py-2 px-4 text-sm font-semibold text-primary">
            <span>Avstand</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <button className="flex items-center space-x-2 rounded-full bg-primary/10 py-2 px-4 text-sm font-semibold text-primary">
            <span>Nyeste</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-2xl mb-2"></div>
                <div className="h-4 bg-muted rounded mb-1"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {listings.map((listing) => (
              <div
                key={listing.id}
                onClick={() => navigate(`/listing/${listing.id}`)}
                className="group cursor-pointer"
              >
                <div className="overflow-hidden rounded-2xl">
                  <img
                    src={listing.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
                    alt={listing.title}
                    className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div className="mt-2">
                  <h3 className="font-bold text-foreground">{listing.title}</h3>
                  {listing.listing_type === 'sell' && listing.price && (
                    <p className="text-sm text-primary font-semibold">
                      ${listing.price}
                    </p>
                  )}
                  {listing.listing_type === 'swap' && (
                    <p className="text-sm text-primary font-semibold">Bytte</p>
                  )}
                  {listing.listing_type === 'giveaway' && (
                    <p className="text-sm text-primary font-semibold">Gratis</p>
                  )}
                  <p className="text-xs text-foreground/70">
                    {listing.location || listing.profiles?.location || '2km borte'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && listings.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Ingen resultater funnet</p>
          </div>
        )}
      </main>

      {/* View on Map Button */}
      <div className="fixed bottom-24 right-6 z-20">
        <Button
          onClick={() => navigate('/map')}
          className="flex items-center justify-center rounded-full bg-accent py-4 px-6 text-white shadow-lg shadow-accent/40 transition-transform active:scale-95"
        >
          <MapPin className="w-5 h-5 mr-2" />
          Se på kart
        </Button>
      </div>
    </div>
  );
};

export default SearchPage;
