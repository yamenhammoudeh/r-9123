import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Heart, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FavoritesPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: favorites, isLoading } = useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('favorites')
        .select(`
          *,
          listings (
            *,
            profiles:user_id (
              full_name,
              location
            )
          )
        `)
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: async (favoriteId: string) => {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('id', favoriteId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast({
        title: "Fjernet",
        description: "Annonsen er fjernet fra favoritter"
      });
    }
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Favoritter</h1>
        </div>
      </div>

      <div className="container py-6">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-24 h-24 bg-muted rounded"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded w-2/3"></div>
                        <div className="h-3 bg-muted rounded w-1/2"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        ) : favorites && favorites.length > 0 ? (
          <div className="space-y-4">
            {favorites.map((fav: any) => {
              const listing = fav.listings;
              if (!listing) return null;

              return (
                <Card key={fav.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      {listing.images && listing.images[0] && (
                        <img
                          src={listing.images[0]}
                          alt={listing.title}
                          className="w-24 h-24 object-cover rounded cursor-pointer"
                          onClick={() => navigate(`/listing/${listing.id}`)}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 
                          className="font-semibold mb-1 cursor-pointer hover:text-primary"
                          onClick={() => navigate(`/listing/${listing.id}`)}
                        >
                          {listing.title}
                        </h3>
                        <div className="flex gap-2 mb-2 flex-wrap">
                          <Badge variant="outline">
                            {listing.listing_type === 'swap' ? 'Bytte' : 
                             listing.listing_type === 'sell' ? 'Selges' : 'Gis bort'}
                          </Badge>
                          {listing.price && (
                            <Badge variant="secondary">{listing.price} kr</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {listing.profiles?.location || 'Ukjent lokasjon'}
                        </p>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFavoriteMutation.mutate(fav.id)}
                          disabled={removeFavoriteMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Fjern
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Heart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Ingen favoritter ennå</h3>
            <p className="text-muted-foreground mb-4">
              Begynn å legge til leker du liker ved å trykke på hjertet
            </p>
            <Button onClick={() => navigate("/search")}>
              Utforsk leker
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FavoritesPage;
