import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filters = [
    { id: "swap", label: "Bytte" },
    { id: "sell", label: "Kjøp" },
    { id: "giveaway", label: "Gis bort" },
  ];

  const categories = [
    { id: "toy", label: "Leker" },
    { id: "book", label: "Bøker" },
    { id: "game", label: "Spill" },
    { id: "sport", label: "Sport" },
    { id: "craft", label: "Hobby" },
    { id: "other", label: "Annet" },
  ];

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['search-listings', searchQuery, activeFilter, selectedCategory],
    queryFn: async () => {
      let query = supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active');

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      if (activeFilter) {
        query = query.eq('listing_type', activeFilter);
      }

      if (selectedCategory) {
        query = query.eq('category', selectedCategory);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg sticky top-0 z-10">
        <h1 className="text-2xl font-bold mb-4">{t("search")}</h1>
        
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 pr-12 h-12 rounded-full border-none bg-white/95"
          />
          <Button
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </Button>
        </div>

        {/* Quick Filters */}
        <ScrollArea className="w-full mt-4">
          <div className="flex gap-2 pb-2">
            {filters.map((filter) => (
              <Badge
                key={filter.id}
                variant={activeFilter === filter.id ? "default" : "secondary"}
                className="px-4 py-2 cursor-pointer whitespace-nowrap"
                onClick={() => setActiveFilter(activeFilter === filter.id ? null : filter.id)}
              >
                {filter.label}
              </Badge>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        {/* Category Filters */}
        <ScrollArea className="w-full mt-2">
          <div className="flex gap-2 pb-2">
            {categories.map((category) => (
              <Badge
                key={category.id}
                variant={selectedCategory === category.id ? "default" : "outline"}
                className="px-3 py-1 cursor-pointer whitespace-nowrap"
                onClick={() => setSelectedCategory(selectedCategory === category.id ? null : category.id)}
              >
                {category.label}
              </Badge>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Results */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            {listings.length} resultater
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-lg mb-2"></div>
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
                className="cursor-pointer"
              >
                <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="aspect-square relative">
                    <img
                      src={listing.images?.[0] || '/placeholder.svg'}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                    />
                    {listing.listing_type === 'giveaway' && (
                      <Badge className="absolute top-2 right-2" variant="secondary">
                        Gratis
                      </Badge>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm line-clamp-1">{listing.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {listing.profiles?.location || 'Unknown location'}
                    </p>
                    {listing.listing_type === 'sell' && listing.price && (
                      <p className="text-sm font-bold text-primary mt-1">
                        {listing.price} kr
                      </p>
                    )}
                    {listing.listing_type === 'swap' && (
                      <p className="text-sm font-bold text-primary mt-1">Bytte</p>
                    )}
                  </div>
                </Card>
              </div>
            ))}
          </div>
        )}

        {!isLoading && listings.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Ingen resultater funnet</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setSearchQuery("");
                setActiveFilter(null);
                setSelectedCategory(null);
              }}
            >
              Nullstill søk
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
