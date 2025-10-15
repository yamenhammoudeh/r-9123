import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import ToyCard from "./ToyCard";
import { useUserLocation } from "@/hooks/useUserLocation";

const ToyGrid = () => {
  const navigate = useNavigate();
  const { location: userLocation } = useUserLocation();

  const { data: listings, isLoading } = useQuery({
    queryKey: ['listings-home'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          profiles:user_id (full_name, location)
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(8);

      if (error) throw error;
      return data;
    }
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-square bg-muted rounded-lg mb-2"></div>
            <div className="h-4 bg-muted rounded mb-1"></div>
            <div className="h-3 bg-muted rounded w-2/3"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {listings?.map((listing: any) => (
        <ToyCard 
          key={listing.id} 
          listing={listing}
          onClick={() => navigate(`/listing/${listing.id}`)}
          userLocation={userLocation}
        />
      ))}
    </div>
  );
};

export default ToyGrid;