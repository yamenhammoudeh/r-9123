import { X } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { SearchFilters } from '@/hooks/useSearchFilters';

interface ActiveFiltersChipsProps {
  filters: SearchFilters;
  onRemoveFilter: (key: keyof SearchFilters) => void;
  onClearAll: () => void;
}

export const ActiveFiltersChips = ({
  filters,
  onRemoveFilter,
  onClearAll,
}: ActiveFiltersChipsProps) => {
  const activeFilters: { key: keyof SearchFilters; label: string }[] = [];

  if (filters.query) {
    activeFilters.push({ key: 'query', label: `Søk: "${filters.query}"` });
  }
  if (filters.categories.length > 0) {
    activeFilters.push({
      key: 'categories',
      label: `Kategorier: ${filters.categories.join(', ')}`,
    });
  }
  if (filters.listingTypes.length > 0) {
    activeFilters.push({
      key: 'listingTypes',
      label: `Type: ${filters.listingTypes.join(', ')}`,
    });
  }
  if (filters.maxDistance) {
    activeFilters.push({
      key: 'maxDistance',
      label: `Maks ${filters.maxDistance} km`,
    });
  }
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const priceLabel = `Pris: ${filters.minPrice || 0} - ${filters.maxPrice || '∞'} kr`;
    activeFilters.push({ key: 'minPrice', label: priceLabel });
  }
  if (filters.condition) {
    activeFilters.push({ key: 'condition', label: `Tilstand: ${filters.condition}` });
  }

  if (activeFilters.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 items-center">
      {activeFilters.map((filter) => (
        <Badge
          key={filter.key}
          variant="secondary"
          className="gap-2 pr-1 text-sm"
        >
          {filter.label}
          <button
            onClick={() => onRemoveFilter(filter.key)}
            className="ml-1 rounded-sm hover:bg-muted p-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      <Button
        variant="ghost"
        size="sm"
        onClick={onClearAll}
        className="h-7 text-xs"
      >
        Nullstill alle
      </Button>
    </div>
  );
};
