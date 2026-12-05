import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export const useProductTour = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [shouldShowTour, setShouldShowTour] = useState(false);

  // Immediate force trigger via localStorage (cross-page safe)
  useEffect(() => {
    if (localStorage.getItem('forceProductTour') === '1') {
      setShouldShowTour(true);
      localStorage.removeItem('forceProductTour');
    }
  }, []);

  // Started from the first-run intro ("Vis meg rundt") or the help page.
  useEffect(() => {
    const start = () => setShouldShowTour(true);
    window.addEventListener("lekebytte:start-tour", start);
    return () => window.removeEventListener("lekebytte:start-tour", start);
  }, []);

  // Fetch tour status
  const { data: profile, isLoading } = useQuery({
    queryKey: ['product-tour-status', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('has_seen_product_tour')
        .eq('id', user!.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Mark tour as seen
  const markTourSeen = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('profiles')
        .update({ has_seen_product_tour: true })
        .eq('id', user!.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-tour-status', user?.id] });
      setShouldShowTour(false);
    }
  });

  // Reset tour (for replay)
  const resetTour = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('profiles')
        .update({ has_seen_product_tour: false })
        .eq('id', user!.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-tour-status', user?.id] });
      setShouldShowTour(true);
    }
  });

  useEffect(() => {
    // Only auto-start after the first-run intro has been seen (the intro explains the basics first).
    if (!isLoading && profile && !profile.has_seen_product_tour && localStorage.getItem("lekebytte-intro-seen-v1") === "1") {
      // Delay tour start by 1 second to let the page load
      const timer = setTimeout(() => {
        setShouldShowTour(true);
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [profile, isLoading]);

  return {
    shouldShowTour,
    setShouldShowTour,
    markTourSeen: markTourSeen.mutate,
    resetTour: resetTour.mutate,
    resetTourAsync: resetTour.mutateAsync,
    forceStart: () => {
      localStorage.setItem('forceProductTour', '1');
      setShouldShowTour(true);
    },
    isLoading
  };
};
