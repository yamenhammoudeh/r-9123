import { useState, useCallback } from 'react';

export interface SearchFilters {
  query: string;
  categories: string[];
  listingTypes: string[];
  maxDistance: number | null;
  searchAddress: string;
  searchLocation: { lat: number; lng: number } | null;
  minPrice: number | null;
  maxPrice: number | null;
  condition: string | null;
  sortBy: string;
}

export const defaultFilters: SearchFilters = {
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
};

export const useSearchFilters = () => {
  const [filters, setFilters] = useState<SearchFilters>(defaultFilters);

  const updateFilter = useCallback(<K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  const hasActiveFilters = useCallback(() => {
    return (
      filters.query !== '' ||
      filters.categories.length > 0 ||
      filters.listingTypes.length > 0 ||
      filters.maxDistance !== null ||
      filters.searchAddress !== '' ||
      filters.minPrice !== null ||
      filters.maxPrice !== null ||
      filters.condition !== null ||
      filters.sortBy !== 'created_at_desc'
    );
  }, [filters]);

  return {
    filters,
    setFilters,
    updateFilter,
    resetFilters,
    hasActiveFilters,
  };
};
