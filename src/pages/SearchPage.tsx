import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ToyCard from "@/components/ToyCard";
import ToyFeedCard from "@/components/ToyFeedCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ArrowLeft, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ViewToggle } from "@/components/ViewToggle";
import { SearchFiltersComponent } from "@/components/SearchFilters";
import { ActiveFiltersChips } from "@/components/ActiveFiltersChips";
import { SaveSearchDialog } from "@/components/SaveSearchDialog";
import { useSearchFilters, defaultFilters, SearchFilters } from "@/hooks/useSearchFilters";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useDebounce } from "@/hooks/useDebounce";

const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { location: userLocation } = useUserLocation();
  const { filters, setFilters, updateFilter, resetFilters, hasActiveFilters } = useSearchFilters();
  const [view, setView] = useState<'grid' | 'feed'>(() => {
    return (localStorage.getItem('search-view') as 'grid' | 'feed') || 'feed';
  });

  const debouncedQuery = useDebounce(filters.query, 500);

  // Load filters from URL params on mount
  useEffect(() => {
    const urlFilters: Partial<SearchFilters> = {};
    
    const q = searchParams.get('q');
    if (q) urlFilters.query = q;
    
    const categories = searchParams.get('categories');
    if (categories) urlFilters.categories = categories.split(',');
    
    const types = searchParams.get('types');
    if (types) urlFilters.listingTypes = types.split(',');
    
    const distance = searchParams.get('distance');
    if (distance) urlFilters.maxDistance = parseInt(distance);
    
    const minPrice = searchParams.get('minPrice');
    if (minPrice) urlFilters.minPrice = parseFloat(minPrice);
    
    const maxPrice = searchParams.get('maxPrice');
    if (maxPrice) urlFilters.maxPrice = parseFloat(maxPrice);
    
    const condition = searchParams.get('condition');
    if (condition) urlFilters.condition = condition;
    
    const sort = searchParams.get('sort');
    if (sort) urlFilters.sortBy = sort;
    
    if (Object.keys(urlFilters).length > 0) {
      setFilters({ ...defaultFilters, ...urlFilters });
    }
  }, []);

  // Save view preference
  useEffect(() => {
    localStorage.setItem('search-view', view);
  }, [view]);

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['search-listings', debouncedQuery, filters.categories, filters.listingTypes, filters.maxDistance, filters.minPrice, filters.maxPrice, filters.condition, filters.sortBy],
    queryFn: async () => {
      let query = supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location)')
        .eq('status', 'active');

      // Text search
      if (debouncedQuery) {
        query = query.or(`title.ilike.%${debouncedQuery}%,description.ilike.%${debouncedQuery}%`);
      }

      // Multi-category search
      if (filters.categories.length > 0) {
        query = query.in('category', filters.categories);
      }

      // Listing types
      if (filters.listingTypes.length > 0) {
        query = query.in('listing_type', filters.listingTypes);
      }

      // Price range
      if (filters.minPrice !== null) {
        query = query.gte('price', filters.minPrice);
      }
      if (filters.maxPrice !== null) {
        query = query.lte('price', filters.maxPrice);
      }

      // Condition
      if (filters.condition) {
        query = query.eq('condition', filters.condition);
      }

      // Sorting
      let orderColumn = 'created_at';
      let ascending = false;
      
      switch (filters.sortBy) {
        case 'created_at_asc':
          orderColumn = 'created_at';
          ascending = true;
          break;
        case 'price_asc':
          orderColumn = 'price';
          ascending = true;
          break;
        case 'price_desc':
          orderColumn = 'price';
          ascending = false;
          break;
        default:
          orderColumn = 'created_at';
          ascending = false;
      }

      const { data, error } = await query.order(orderColumn, { ascending });

      if (error) throw error;

      // Distance filtering (client-side for now)
      let filteredData = data || [];
      if (filters.maxDistance && userLocation) {
        filteredData = filteredData.filter((listing) => {
          if (!listing.latitude || !listing.longitude) return false;
          
          const distance = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            listing.latitude,
            listing.longitude
          );
          
          return distance <= filters.maxDistance!;
        });
      }

      return filteredData;
    },
  });

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const toRad = (value: number): number => {
    return (value * Math.PI) / 180;
  };

  const handleRemoveFilter = (key: keyof SearchFilters) => {
    if (key === 'categories' || key === 'listingTypes') {
      updateFilter(key, []);
    } else if (key === 'minPrice') {
      updateFilter('minPrice', null);
      updateFilter('maxPrice', null);
    } else {
      updateFilter(key, key === 'sortBy' ? 'created_at_desc' : (key === 'query' ? '' : null) as any);
    }
  };

  const activeFilterCount = [
    filters.query,
    filters.categories.length > 0,
    filters.listingTypes.length > 0,
    filters.maxDistance,
    filters.minPrice !== null || filters.maxPrice !== null,
    filters.condition,
  ].filter(Boolean).length;

  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Ultra Compact Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b">
        <div className="p-2.5">
          {/* Single Row: Back + Search + Settings */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => navigate('/')}
              className="flex h-9 w-9 items-center justify-center text-foreground shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            
            {/* Compact Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Søk etter leker..."
                value={filters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
                className="pl-9 pr-3 h-9 text-sm border-muted"
              />
            </div>

            {/* Settings Icon */}
            <Sheet open={showSettings} onOpenChange={setShowSettings}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-9 w-9 shrink-0 relative"
                >
                  <SlidersHorizontal className="h-5 w-5" />
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-medium">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[85vh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Innstillinger og Filter</SheetTitle>
                </SheetHeader>
                
                <div className="py-6 space-y-6">
                  {/* View Toggle */}
                  <div>
                    <label className="text-sm font-medium mb-3 block">Visning</label>
                    <ViewToggle view={view} onViewChange={setView} />
                  </div>

                  <div className="border-t pt-6">
                    <label className="text-sm font-medium mb-3 block">Filter</label>
                    {/* Search Filters - rendered inline without the modal */}
                    <div className="space-y-4">
                      <SearchFiltersComponent
                        filters={filters}
                        onFiltersChange={setFilters}
                        activeFilterCount={activeFilterCount}
                      />
                    </div>
                  </div>

                  {/* Save Search */}
                  <div className="border-t pt-6">
                    <SaveSearchDialog
                      filters={filters}
                      hasActiveFilters={hasActiveFilters()}
                    />
                  </div>

                  {/* Active Filters */}
                  {hasActiveFilters() && (
                    <div className="pt-4 border-t">
                      <label className="text-sm font-medium mb-3 block">Aktive filter</label>
                      <ActiveFiltersChips
                        filters={filters}
                        onRemoveFilter={handleRemoveFilter}
                        onClearAll={resetFilters}
                      />
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Results Count - Ultra Compact */}
          <p className="text-xs text-muted-foreground mt-1.5 ml-11">
            {isLoading ? 'Søker...' : `${listings.length} resultater`}
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4">
        {isLoading ? (
          <div className={view === 'grid' ? 'grid grid-cols-2 gap-4' : 'space-y-4'}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className={view === 'grid' ? 'aspect-square bg-muted rounded-md mb-1.5' : 'aspect-[4/5] bg-muted rounded-lg mb-3'} />
                <div className="h-3 bg-muted rounded mb-1" />
                <div className="h-2 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : view === 'grid' ? (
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
        ) : (
          <div className="space-y-4">
            {listings.map((listing) => (
              <ToyFeedCard
                key={listing.id}
                listing={listing}
              />
            ))}
          </div>
        )}

        {!isLoading && listings.length === 0 && (
          <div className="text-center py-12 space-y-4">
            <p className="text-muted-foreground text-lg">Ingen resultater funnet</p>
            <p className="text-sm text-muted-foreground">
              Prøv å justere filtrene eller{' '}
              <button
                onClick={() => resetFilters()}
                className="text-primary underline"
              >
                nullstill søket
              </button>
            </p>
            {hasActiveFilters() && (
              <SaveSearchDialog
                filters={filters}
                hasActiveFilters={true}
              />
            )}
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
