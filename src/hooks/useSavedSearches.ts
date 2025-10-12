import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { SearchFilters } from './useSearchFilters';

export interface SavedSearch {
  id: string;
  user_id: string;
  search_name: string;
  search_query: string | null;
  categories: string[];
  listing_types: string[];
  max_distance: number | null;
  min_price: number | null;
  max_price: number | null;
  condition: string | null;
  sort_by: string;
  notifications_enabled: boolean;
  notification_frequency: string;
  last_notified_at: string | null;
  created_at: string;
  updated_at: string;
}

export const useSavedSearches = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: savedSearches, isLoading } = useQuery({
    queryKey: ['saved-searches', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('saved_searches')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as SavedSearch[];
    },
    enabled: !!user,
  });

  const createSavedSearch = useMutation({
    mutationFn: async (params: {
      searchName: string;
      filters: SearchFilters;
      notificationsEnabled: boolean;
      notificationFrequency: string;
    }) => {
      if (!user) throw new Error('Must be logged in');

      const { data, error } = await supabase
        .from('saved_searches')
        .insert({
          user_id: user.id,
          search_name: params.searchName,
          search_query: params.filters.query || null,
          categories: params.filters.categories,
          listing_types: params.filters.listingTypes,
          max_distance: params.filters.maxDistance,
          min_price: params.filters.minPrice,
          max_price: params.filters.maxPrice,
          condition: params.filters.condition,
          sort_by: params.filters.sortBy,
          notifications_enabled: params.notificationsEnabled,
          notification_frequency: params.notificationFrequency,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
      toast({
        title: 'Søk lagret',
        description: 'Søket ditt har blitt lagret.',
      });
    },
    onError: () => {
      toast({
        title: 'Feil',
        description: 'Kunne ikke lagre søket.',
        variant: 'destructive',
      });
    },
  });

  const updateSavedSearch = useMutation({
    mutationFn: async (params: {
      id: string;
      updates: Partial<SavedSearch>;
    }) => {
      const { data, error } = await supabase
        .from('saved_searches')
        .update(params.updates)
        .eq('id', params.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
      toast({
        title: 'Oppdatert',
        description: 'Søket har blitt oppdatert.',
      });
    },
  });

  const deleteSavedSearch = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('saved_searches')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-searches'] });
      toast({
        title: 'Slettet',
        description: 'Søket har blitt slettet.',
      });
    },
  });

  return {
    savedSearches: savedSearches || [],
    isLoading,
    createSavedSearch,
    updateSavedSearch,
    deleteSavedSearch,
  };
};
