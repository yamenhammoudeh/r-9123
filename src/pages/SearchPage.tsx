import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Search, ChevronDown, MapPin, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import ToyCard from "@/components/ToyCard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useUserLocation } from "@/hooks/useUserLocation";

const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { location: userLocation } = useUserLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price-low" | "price-high" | "distance">("newest");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const categories = ["leker", "biler", "dukker", "bøker", "spill", "Byggeklosser"];

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['search-listings', searchQuery, sortBy, selectedCategory, selectedType],
    queryFn: async () => {
      let query = supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active');

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
      }

      if (selectedCategory) {
        query = query.eq('category', selectedCategory);
      }

      if (selectedType) {
        query = query.eq('listing_type', selectedType);
      }

      let orderColumn: string;
      let ascending: boolean;
      
      switch (sortBy) {
        case 'price-low':
          orderColumn = 'price';
          ascending = true;
          break;
        case 'price-high':
          orderColumn = 'price';
          ascending = false;
          break;
        case 'distance':
          // For now, sort by location alphabetically (can be improved with geolocation)
          orderColumn = 'location';
          ascending = true;
          break;
        case 'newest':
        default:
          orderColumn = 'created_at';
          ascending = false;
          break;
      }

      const { data, error } = await query.order(orderColumn, { ascending });

      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b shadow-sm">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <button 
              onClick={() => navigate('/')}
              className="flex h-10 w-10 items-center justify-center rounded-full text-foreground"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="font-display text-2xl text-primary">Søk Leker</h1>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowSearchInput(!showSearchInput)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-foreground"
              >
                <Search className="w-6 h-6" />
              </button>
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <button className="flex h-10 w-10 items-center justify-center rounded-full text-foreground">
                    <Menu className="w-6 h-6" />
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                  <SheetHeader>
                    <SheetTitle>Filtre</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 space-y-6">
                    {/* Type Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Type</label>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="outline"
                            className="w-full justify-between"
                          >
                            <span>
                              {selectedType === 'swap' ? 'Bytte' : selectedType === 'giveaway' ? 'Gisbort' : selectedType === 'sell' ? 'Til Salgs' : 'Alle typer'}
                            </span>
                            <ChevronDown className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-full bg-background border z-50">
                          <DropdownMenuItem onClick={() => { setSelectedType(null); setFiltersOpen(false); }}>
                            Alle typer
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedType('swap'); setFiltersOpen(false); }}>
                            Bytte
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedType('giveaway'); setFiltersOpen(false); }}>
                            Gisbort
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setSelectedType('sell'); setFiltersOpen(false); }}>
                            Til Salgs
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Sorting Options */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Sortering</label>
                      <div className="space-y-2">
                        <Button 
                          variant={sortBy === "newest" ? "default" : "outline"}
                          className="w-full justify-start"
                          onClick={() => { setSortBy("newest"); setFiltersOpen(false); }}
                        >
                          Nyeste
                        </Button>
                        <Button 
                          variant={sortBy === "distance" ? "default" : "outline"}
                          className="w-full justify-start"
                          onClick={() => { setSortBy("distance"); setFiltersOpen(false); }}
                        >
                          Avstand
                        </Button>
                        <Button 
                          variant={sortBy === "price-low" ? "default" : "outline"}
                          className="w-full justify-start"
                          onClick={() => { setSortBy("price-low"); setFiltersOpen(false); }}
                        >
                          Pris: Lavest først
                        </Button>
                        <Button 
                          variant={sortBy === "price-high" ? "default" : "outline"}
                          className="w-full justify-start"
                          onClick={() => { setSortBy("price-high"); setFiltersOpen(false); }}
                        >
                          Pris: Høyest først
                        </Button>
                      </div>
                    </div>

                    {/* Category Filter */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Kategori</label>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="outline"
                            className="w-full justify-between"
                          >
                            <span>{selectedCategory || "Alle kategorier"}</span>
                            <ChevronDown className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-full bg-background border z-50">
                          <DropdownMenuItem onClick={() => { setSelectedCategory(null); setFiltersOpen(false); }}>
                            Alle kategorier
                          </DropdownMenuItem>
                          {categories.map((category) => (
                            <DropdownMenuItem 
                              key={category}
                              onClick={() => { setSelectedCategory(category); setFiltersOpen(false); }}
                            >
                              {category}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Reset Button */}
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => {
                        setSelectedType(null);
                        setSelectedCategory(null);
                        setSortBy("newest");
                        setFiltersOpen(false);
                      }}
                    >
                      Nullstill filtre
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Search Input */}
          {showSearchInput && (
            <div className="mb-4">
              <Input
                type="text"
                placeholder="Søk etter leker..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-6">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-md mb-1.5"></div>
                <div className="h-3 bg-muted rounded mb-1"></div>
                <div className="h-2 bg-muted rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {listings.map((listing) => (
              <ToyCard
                key={listing.id}
                listing={listing}
                onClick={() => navigate(`/listing/${listing.id}`)}
                showPrice={true}
                userLocation={userLocation}
              />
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
