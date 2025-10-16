import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface FavoriteFolder {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export const useFavoriteFolders = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: folders, isLoading } = useQuery({
    queryKey: ['favorite-folders', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('favorite_folders')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      return data as FavoriteFolder[];
    },
    enabled: !!user,
  });

  const createFolder = useMutation({
    mutationFn: async (name: string) => {
      if (!user) throw new Error('Must be logged in');

      const { data, error } = await supabase
        .from('favorite_folders')
        .insert({ user_id: user.id, name })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-folders'] });
      toast({
        title: 'Mappe opprettet',
        description: 'Mappen er opprettet.',
      });
    },
    onError: () => {
      toast({
        title: 'Feil',
        description: 'Kunne ikke opprette mappen.',
        variant: 'destructive',
      });
    },
  });

  const updateFolder = useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { data, error } = await supabase
        .from('favorite_folders')
        .update({ name })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-folders'] });
      toast({
        title: 'Oppdatert',
        description: 'Mappen er oppdatert.',
      });
    },
  });

  const deleteFolder = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('favorite_folders')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-folders'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast({
        title: 'Slettet',
        description: 'Mappen er slettet.',
      });
    },
  });

  return {
    folders: folders || [],
    isLoading,
    createFolder,
    updateFolder,
    deleteFolder,
  };
};
