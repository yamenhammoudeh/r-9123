import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Slider } from './ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { SlidersHorizontal } from 'lucide-react';
import { SearchFilters as SearchFiltersType } from '@/hooks/useSearchFilters';

interface SearchFiltersProps {
  filters: SearchFiltersType;
  onFiltersChange: (filters: SearchFiltersType) => void;
  activeFilterCount: number;
}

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
  { value: 'price_asc', label: 'Laveste pris' },
  { value: 'price_desc', label: 'Høyeste pris' },
];

interface SearchFiltersProps {
  filters: SearchFiltersType;
  onFiltersChange: (filters: SearchFiltersType) => void;
  activeFilterCount: number;
  resultsCount?: number;
  isLoading?: boolean;
}

export const SearchFiltersComponent = ({
  filters,
  onFiltersChange,
  activeFilterCount,
  resultsCount,
  isLoading = false,
}: SearchFiltersProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);

  // Fetch categories from database
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order');
      
      if (error) throw error;
      return data;
    }
  });

  const handleApply = () => {
    onFiltersChange(localFilters);
    setIsOpen(false);
  };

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

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          Filtrer
          {activeFilterCount > 0 && (
            <span className="ml-1 rounded-full bg-primary text-primary-foreground px-2 py-0.5 text-xs">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center justify-between">
            <span>Filtre</span>
            {resultsCount !== undefined && (
              <span className="text-sm font-normal text-muted-foreground">
                {isLoading ? 'Søker...' : `${resultsCount} resultater`}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-6 py-6">
          {/* Search Query */}
          <div className="space-y-2">
            <Label>Søkeord</Label>
            <Input
              placeholder="Søk etter leker..."
              value={localFilters.query}
              onChange={(e) =>
                setLocalFilters({ ...localFilters, query: e.target.value })
              }
            />
          </div>

          {/* Categories */}
          <div className="space-y-2">
            <Label>Kategorier</Label>
            <div className="grid grid-cols-2 gap-3">
              {categories.map((category: any) => (
                <div key={category.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={category.id}
                    checked={localFilters.categories.includes(category.name)}
                    onCheckedChange={() => toggleCategory(category.name)}
                  />
                  <label
                    htmlFor={category.id}
                    className="text-sm cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {category.emoji} {category.name}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Listing Types */}
          <div className="space-y-2">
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
                    className="text-sm cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {type.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Distance */}
          <div className="space-y-2">
            <Label>Maks avstand: {localFilters.maxDistance || 'Ingen grense'} km</Label>
            <Slider
              value={[localFilters.maxDistance || 50]}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, maxDistance: value[0] })
              }
              max={100}
              step={5}
              className="w-full"
            />
          </div>

          {/* Price Range */}
          <div className="space-y-2">
            <Label>Prisintervall</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                placeholder="Min pris"
                value={localFilters.minPrice || ''}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    minPrice: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
              <Input
                type="number"
                placeholder="Maks pris"
                value={localFilters.maxPrice || ''}
                onChange={(e) =>
                  setLocalFilters({
                    ...localFilters,
                    maxPrice: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />
            </div>
          </div>

          {/* Condition */}
          <div className="space-y-2">
            <Label>Tilstand</Label>
            <Select
              value={localFilters.condition || ''}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, condition: value || null })
              }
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
          <div className="space-y-2">
            <Label>Sorter etter</Label>
            <Select
              value={localFilters.sortBy}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, sortBy: value })
              }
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

          <div className="flex gap-2 pt-4">
            <Button onClick={handleApply} className="flex-1">
              Bruk filtre
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setLocalFilters({
                  query: '',
                  categories: [],
                  listingTypes: [],
                  maxDistance: null,
                  searchAddress: '',
                  searchLocation: null,
                  minPrice: null,
                  maxPrice: null,
                  condition: null,
                  sortBy: 'created_at_desc',
                });
              }}
            >
              Nullstill
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
