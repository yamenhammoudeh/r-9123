import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import ToyCard from "@/components/ToyCard";
import { ToyListRow, type RowAction } from "@/components/ToyListRow";
import ToyFeedCard from "@/components/ToyFeedCard";
import ListingDetailModal from "@/components/ListingDetailModal";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { MapPin, Search, SlidersHorizontal, Check, RotateCcw, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ViewToggle } from "@/components/ViewToggle";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ActiveFiltersChips } from "@/components/ActiveFiltersChips";
import { SaveSearchDialog } from "@/components/SaveSearchDialog";
import { useSearchFilters, defaultFilters, SearchFilters } from "@/hooks/useSearchFilters";
import { useDebounce } from "@/hooks/useDebounce";
import { NewListingsBanner } from "@/components/NewListingsBanner";
import { useQueryClient } from "@tanstack/react-query";
import { playRetroHappySound } from "@/lib/soundEffects";
import { AreaMapDialog } from "@/components/AreaMapDialog";
import ProductTour from "@/components/ProductTour";
import { useProductTour } from "@/hooks/useProductTour";
import { motion } from "framer-motion";
import { HelpCircle } from "lucide-react";
import { Mascot } from "@/components/fun/Mascot";
import { Icon3D, categoryIcon } from "@/components/fun/Icon3D";
import { useAuth } from "@/contexts/AuthContext";

// Pastel bubble colours for the category row.
const BUBBLE_TINTS = ["hsl(var(--sun-soft))", "hsl(var(--sky-soft))", "hsl(var(--peach-soft))", "hsl(152 60% 90%)", "hsl(268 80% 94%)"];

const SearchPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { filters, setFilters, updateFilter, resetFilters, hasActiveFilters } = useSearchFilters();
  const queryClient = useQueryClient();
  const [newListingsCount, setNewListingsCount] = useState(0);
  const [view, setView] = useState<'grid' | 'feed'>(() => {
    return (localStorage.getItem('search-view-v2') as 'grid' | 'feed') || 'feed';
  });
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [detailAction, setDetailAction] = useState<RowAction | undefined>();
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMapDialog, setShowMapDialog] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);

  const { shouldShowTour, setShouldShowTour, markTourSeen } = useProductTour();
  const { user } = useAuth();

  // Fetch logo from admin settings
  const { data: logoUrl } = useQuery({
    queryKey: ['site-logo'],
    queryFn: async (): Promise<string | null> => {
      try {
        const { data, error } = await supabase
          .from('admin_settings')
          .select('setting_value')
          .eq('setting_key', 'logo_url')
          .maybeSingle();
        
        if (error) return null;
        return data?.setting_value as string || null;
      } catch (error) {
        console.error('Error fetching logo:', error);
        return null;
      }
    }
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
    
    // Check for seller filter
    const seller = searchParams.get('seller');
    if (seller) {
      // Handled separately in the query
    }
    
    if (Object.keys(urlFilters).length > 0) {
      setFilters({ ...defaultFilters, ...urlFilters });
    }
  }, []);

  // Save view preference
  useEffect(() => {
    localStorage.setItem('search-view-v2', view);
  }, [view]);

  // Setup realtime subscription for new listings
  useEffect(() => {
    const channel = supabase
      .channel('search-listings-changes')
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
    queryClient.invalidateQueries({ queryKey: ['search-listings'] });
    setNewListingsCount(0);
    playRetroHappySound();
  };

  // The child's own toys, shown as a small row at the top of the list.
  const { data: myToys = [] } = useQuery({
    queryKey: ['my-toys-strip', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('listings')
        .select('id,title,images')
        .eq('user_id', user!.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(20);
      return data || [];
    },
  });

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['search-listings', debouncedQuery, filters.categories, filters.listingTypes, filters.maxDistance, filters.searchLocation, filters.minPrice, filters.maxPrice, filters.condition, filters.sortBy, searchParams.get('seller')],
    queryFn: async () => {
      let query = supabase
        .from('listings')
        .select('*, profiles:user_id(id, full_name, avatar_url, location), likes_count')
        .eq('status', 'active')
        .is('swap_day_id' as any, null);

      // Filter by seller if specified
      const sellerParam = searchParams.get('seller');
      if (sellerParam) {
        query = query.eq('user_id', sellerParam);
      }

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
        case 'likes_desc':
          orderColumn = 'likes_count';
          ascending = false;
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

      // Distance filtering (client-side)
      let filteredData = data || [];
      if (filters.maxDistance && filters.searchLocation) {
        filteredData = filteredData.filter((listing) => {
          if (!listing.latitude || !listing.longitude) return false;
          
          const distance = calculateDistance(
            filters.searchLocation!.lat,
            filters.searchLocation!.lng,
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

  const findNearMe = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => handleApplyMapArea('Min posisjon', { lat: pos.coords.latitude, lng: pos.coords.longitude }, 25),
      () => {},
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleApplyMapArea = (address: string, location: { lat: number; lng: number } | null, distance: number | null) => {
    updateFilter('searchAddress', address);
    updateFilter('searchLocation', location);
    updateFilter('maxDistance', distance);
  };

  // Fetch categories from database
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true });
      
      if (error) throw error;
      return data;
    }
  });

  const CONDITIONS = [
    { value: 'new', label: 'Ny' },
    { value: 'like_new', label: 'Som ny' },
    { value: 'good', label: 'Brukt' },
    { value: 'fair', label: 'Veldig brukt' },
  ];

  const LISTING_TYPES = [
    { value: 'swap', label: 'Bytte' },
    { value: 'sell', label: 'Salg' },
    { value: 'giveaway', label: 'Gisbort' },
  ];

  const SORT_OPTIONS = [
    { value: 'created_at_desc', label: 'Nyeste først' },
    { value: 'created_at_asc', label: 'Eldste først' },
    { value: 'likes_desc', label: 'Mest populære' },
    { value: 'price_asc', label: 'Laveste pris' },
    { value: 'price_desc', label: 'Høyeste pris' },
  ];

  const toggleCategory = (category: string) => {
    const newCategories = localFilters.categories.includes(category)
      ? localFilters.categories.filter((c) => c !== category)
      : [...localFilters.categories, category];
    setLocalFilters({ ...localFilters, categories: newCategories });
  };

  const toggleListingType = (type: string) => {
    const newTypes = localFilters.listingTypes.includes(type)
      ? localFilters.listingTypes.filter((t) => t !== type)
      : [...localFilters.listingTypes, type];
    setLocalFilters({ ...localFilters, listingTypes: newTypes });
  };

  const handleApplyFilters = () => {
    setFilters(localFilters);
    setShowSettings(false);
  };

  const handleResetFilters = () => {
    setLocalFilters(defaultFilters);
    setFilters(defaultFilters);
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
      
      {/* Utforsk header (design system: teal header, rounded bottom, search on paper) */}
      <header className="app-header sticky top-0 z-20">
        <div className="px-4 pt-3 pb-4 space-y-3">
          <div className="flex items-center justify-between min-h-11">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/icon-192.png"
                alt="Lekebytte"
                className="h-9 w-9 rounded-xl cursor-pointer shrink-0 shadow-sm"
                onClick={() => navigate('/')}
              />
              <h1 className="text-[30px] leading-none font-extrabold tracking-tight">Leker</h1>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="app-header-muted text-[13px]">
                {isLoading ? 'Søker…' : `${listings.length} leker`}
              </span>
              <Button size="icon" variant="ghost" aria-label="Slik bytter du" onClick={() => navigate('/hjelp')} className="app-header-btn h-11 w-11 rounded-full bg-transparent">
                <HelpCircle className="h-6 w-6" />
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Hva vil barna bytte til?"
                value={filters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
                className="app-header-field pl-11 pr-4 h-12 text-base rounded-full border-0 placeholder:text-muted-foreground"
              />
            </div>

            {/* Settings Icon */}
            <Sheet open={showSettings} onOpenChange={setShowSettings}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  aria-label="Filtre og visning"
                  className="app-header-btn h-12 w-12 shrink-0 relative rounded-full"
                >
                  <SlidersHorizontal className="h-5 w-5" />
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-secondary text-secondary-foreground text-xs flex items-center justify-center font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[92dvh] w-full max-w-full overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain pt-14 text-foreground rounded-t-[24px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center justify-between">
                    <span>Innstillinger og Filter</span>
                    <span className="text-sm font-normal text-muted-foreground">
                      {isLoading ? 'Søker...' : `${listings.length} resultater`}
                    </span>
                  </SheetTitle>
                </SheetHeader>
                
                <div className="py-6 space-y-6">
                  {/* View Toggle */}
                  <div>
                    <Label>Visning</Label>
                    <div className="mt-3">
                      <ViewToggle view={view} onViewChange={setView} />
                    </div>
                  </div>

                  {/* Categories */}
                  <div className="space-y-3 border-t pt-6">
                    <Label>Kategorier</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {categories.map((category: any) => (
                        <div key={category.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`cat-${category.id}`}
                            checked={localFilters.categories.includes(category.name)}
                            onCheckedChange={() => toggleCategory(category.name)}
                          />
                          <label
                            htmlFor={`cat-${category.id}`}
                            className="text-sm cursor-pointer leading-none flex items-center gap-2"
                          >
                            {category.emoji && <span className="text-base">{category.emoji}</span>}
                            {category.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Listing Types */}
                  <div className="space-y-3 border-t pt-6">
                    <Label>Type</Label>
                    <div className="space-y-3">
                      {LISTING_TYPES.map((type) => (
                        <div key={type.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={type.value}
                            checked={localFilters.listingTypes.includes(type.value)}
                            onCheckedChange={() => toggleListingType(type.value)}
                          />
                          <label
                            htmlFor={type.value}
                            className="text-sm cursor-pointer leading-none"
                          >
                            {type.label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Location and Max Distance - Trigger for Map Dialog */}
                  <div className="border-t pt-6">
                    <Label>Område i kart</Label>
                    <Button
                      variant="outline"
                      className="w-full mt-3 justify-start text-left h-auto py-3"
                      onClick={() => setShowMapDialog(true)}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <MapPin className="h-4 w-4 shrink-0" />
                        <div className="flex-1 min-w-0">
                          {filters.searchAddress ? (
                            <div className="space-y-0.5">
                              <div className="text-sm font-medium truncate">{filters.searchAddress}</div>
                              <div className="text-xs text-muted-foreground">
                                {filters.maxDistance ? `Maks ${filters.maxDistance} km` : 'Ingen grense'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">
                              {filters.maxDistance ? `Maks ${filters.maxDistance} km` : 'Velg område på kart'}
                            </span>
                          )}
                        </div>
                      </div>
                    </Button>
                  </div>

                  {/* Price Range */}
                  <div className="space-y-3 border-t pt-6">
                    <Label>Prisintervall</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="number"
                        placeholder="Min pris"
                        value={localFilters.minPrice || ''}
                        onChange={(e) => setLocalFilters({ ...localFilters, minPrice: e.target.value ? Number(e.target.value) : null })}
                      />
                      <Input
                        type="number"
                        placeholder="Maks pris"
                        value={localFilters.maxPrice || ''}
                        onChange={(e) => setLocalFilters({ ...localFilters, maxPrice: e.target.value ? Number(e.target.value) : null })}
                      />
                    </div>
                  </div>

                  {/* Condition */}
                  <div className="space-y-3 border-t pt-6">
                    <Label>Tilstand</Label>
                    <Select
                      value={localFilters.condition || ''}
                      onValueChange={(value) => setLocalFilters({ ...localFilters, condition: value || null })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Velg tilstand" />
                      </SelectTrigger>
                      <SelectContent>
                        {CONDITIONS.map((condition) => (
                          <SelectItem key={condition.value} value={condition.value}>
                            {condition.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Sort By */}
                  <div className="space-y-3 border-t pt-6">
                    <Label>Sorter etter</Label>
                    <Select
                      value={localFilters.sortBy}
                      onValueChange={(value) => setLocalFilters({ ...localFilters, sortBy: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SORT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Save Search */}
                  <div className="border-t pt-6">
                    <SaveSearchDialog
                      filters={localFilters}
                      hasActiveFilters={
                        localFilters.query !== '' ||
                        localFilters.categories.length > 0 ||
                        localFilters.listingTypes.length > 0 ||
                        localFilters.maxDistance !== null ||
                        localFilters.searchAddress !== '' ||
                        localFilters.minPrice !== null ||
                        localFilters.maxPrice !== null ||
                        localFilters.condition !== null ||
                        localFilters.sortBy !== 'created_at_desc'
                      }
                    />
                  </div>

                  {/* Active Filters */}
                  {hasActiveFilters() && (
                    <div className="pt-6 border-t">
                      <Label className="mb-3 block">Aktive filter</Label>
                      <ActiveFiltersChips
                        filters={filters}
                        onRemoveFilter={handleRemoveFilter}
                        onClearAll={resetFilters}
                      />
                    </div>
                  )}

                  {/* Apply and Reset Buttons */}
                  <div className="border-t pt-6 flex gap-3 sticky bottom-0 bg-background pb-4 max-w-full overflow-x-hidden">
                    <Button 
                      onClick={handleApplyFilters}
                      className="flex-1 min-w-0"
                      size="lg"
                    >
                      <Check className="mr-2 h-5 w-5" />
                      Bruk filtre
                    </Button>
                    <Button 
                      onClick={handleResetFilters}
                      variant="outline"
                      className="flex-1 min-w-0"
                      size="lg"
                    >
                      <RotateCcw className="mr-2 h-5 w-5" />
                      Nullstill
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow px-3 pt-4">

        {categories.length > 0 && (
          <div className="-mx-3 mb-3 flex gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none]" role="list" aria-label="Kategorier">
            {categories.map((c: any, i: number) => {
              const active = filters.categories.includes(c.name);
              return (
                <motion.button
                  key={c.id}
                  type="button"
                  role="listitem"
                  aria-pressed={active}
                  onClick={() => updateFilter('categories', active ? [] : [c.name])}
                  className="flex w-[72px] shrink-0 flex-col items-center gap-1.5"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: Math.min(i, 10) * 0.03 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <span
                    className={`grid h-16 w-16 place-items-center rounded-full transition-shadow ${active ? "ring-[3px] ring-primary shadow-lg" : ""}`}
                    style={{ background: BUBBLE_TINTS[i % BUBBLE_TINTS.length] }}
                  >
                    <Icon3D name={categoryIcon(c.name, c.emoji)} size={40} />
                  </span>
                  <span className={`line-clamp-1 text-xs ${active ? "font-extrabold text-primary" : "font-semibold"}`}>{c.name}</span>
                </motion.button>
              );
            })}
          </div>
        )}
        {myToys.length > 0 && !searchParams.get('seller') && (
          <section className="mb-5 px-1" aria-label="Dine leker">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xl font-extrabold">Dine leker</h2>
              <button type="button" onClick={() => navigate('/my-listings')} className="min-h-11 text-sm font-bold text-primary">Se alle</button>
            </div>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {myToys.map((t: any) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { setDetailAction(undefined); setSelectedListingId(t.id); setShowDetailModal(true); }}
                  className="relative h-32 w-32 shrink-0 overflow-hidden rounded-[10px] bg-muted shadow-[0_8px_18px_-10px_rgba(16,24,48,0.4)] active:scale-95"
                >
                  <img src={t.images?.[0] || '/placeholder.svg'} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
                  <span className="absolute bottom-1.5 left-2 right-2 line-clamp-1 text-left text-[12px] font-bold text-white">{t.title}</span>
                </button>
              ))}
              <button type="button" onClick={() => navigate('/add')} aria-label="Legg ut en ny leke" className="grid h-32 w-24 shrink-0 place-items-center rounded-[10px] border-2 border-dashed border-primary/40 bg-primary/5 text-primary active:scale-95">
                <span className="flex flex-col items-center gap-1 text-xs font-bold"><Plus className="h-6 w-6" strokeWidth={2.5} /> Ny leke</span>
              </button>
            </div>
          </section>
        )}
        <div className="flex items-center justify-between gap-2 mb-3 px-1">
          <h2 className="text-xl font-extrabold">{filters.searchLocation ? 'I nærheten' : 'Nye leker'}</h2>
          {!filters.searchLocation && (
            <Button
              variant="outline"
              onClick={findNearMe}
              className="h-11 flex items-center gap-2 rounded-full border-2 border-primary bg-card px-4 text-sm font-bold text-primary transition-all active:scale-[0.97]"
            >
              <MapPin className="w-4 h-4" /> Nær meg
            </Button>
          )}
        </div>
        {isLoading ? (
          <div className={view === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3' : 'space-y-4'}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className={view === 'grid' ? 'aspect-square bg-muted rounded-md mb-1.5' : 'aspect-[4/5] bg-muted rounded-lg mb-3'} />
                <div className="h-3 bg-muted rounded mb-1" />
                <div className="h-2 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="-mx-1 max-w-2xl space-y-3 sm:mx-auto">
            {listings.map((listing: any, idx: number) => view === "feed" ? (
              <ToyFeedCard
                key={listing.id}
                listing={listing}
                onClick={() => {
                  setDetailAction(undefined);
                  setSelectedListingId(listing.id);
                  setShowDetailModal(true);
                }}
              />
            ) : (
              <ToyListRow
                key={listing.id}
                toy={listing}
                index={idx}
                onOpen={() => {
                  setDetailAction(undefined);
                  setSelectedListingId(listing.id);
                  setShowDetailModal(true);
                }}
                onAction={(a) => {
                  setDetailAction(a);
                  setSelectedListingId(listing.id);
                  setShowDetailModal(true);
                }}
              />
            ))}
          </div>
        )}

        {!isLoading && listings.length === 0 && (
          <div className="text-center py-10 space-y-4">
            <div className="mx-auto grid h-36 w-36 place-items-center rounded-full bg-[hsl(var(--peach-soft))]"><Mascot size={110} mood="wow" /></div>
            <p className="text-xl font-extrabold">Fant ingen leker her</p>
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
      <div className="app-map-control fixed right-3 z-20">
        <Button
          onClick={() => navigate('/map')}
          aria-label="Se på kart"
          title="Se på kart"
          size="icon"
          className="h-12 w-12 rounded-full bg-secondary text-secondary-foreground shadow-md hover:bg-secondary/90"
        >
          <MapPin className="w-5 h-5" />
        </Button>
      </div>

      {/* Listing Detail Modal */}
      {selectedListingId && (
        <ListingDetailModal
          open={showDetailModal}
          onOpenChange={setShowDetailModal}
          listingId={selectedListingId}
          initialAction={detailAction}
        />
      )}

      {/* Area Map Dialog */}
      <AreaMapDialog
        open={showMapDialog}
        onOpenChange={setShowMapDialog}
        searchAddress={filters.searchAddress}
        searchLocation={filters.searchLocation}
        maxDistance={filters.maxDistance}
        onApply={handleApplyMapArea}
      />
    </div>
  );
};

export default SearchPage;
