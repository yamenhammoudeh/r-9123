import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Coins, ArrowLeftRight } from "lucide-react";

const OffersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Fetch received offers with offer items
  const { data: receivedOffers = [], isLoading: receivedLoading } = useQuery({
    queryKey: ['offers-received', user?.id],
    queryFn: async () => {
      const { data: offers, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_profile:profiles!offers_from_user_id_fkey(id, full_name, avatar_url),
          listing:listings!offers_listing_id_fkey(id, title, images)
        `)
        .eq('to_user_id', user?.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Fetch offer items for each offer
      const offersWithItems = await Promise.all(
        (offers || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listing:listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user,
  });

  // Fetch sent offers with offer items
  const { data: sentOffers = [], isLoading: sentLoading } = useQuery({
    queryKey: ['offers-sent', user?.id],
    queryFn: async () => {
      const { data: offers, error } = await supabase
        .from('offers')
        .select(`
          *,
          to_profile:profiles!offers_to_user_id_fkey(id, full_name, avatar_url),
          listing:listings!offers_listing_id_fkey(id, title, images)
        `)
        .eq('from_user_id', user?.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Fetch offer items for each offer
      const offersWithItems = await Promise.all(
        (offers || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listing:listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user,
  });

  const OfferCard = ({ offer, isReceived }: { offer: any; isReceived: boolean }) => {
    const getOfferTypeDisplay = () => {
      const itemCount = offer.offer_items?.length || 0;
      if (offer.offer_type === 'swap' && itemCount > 0) {
        return (
          <div className="flex items-center gap-1 text-secondary">
            <ArrowLeftRight className="h-4 w-4" />
            <span className="font-medium">
              {itemCount} leke{itemCount > 1 ? 'r' : ''}
              {offer.coin_amount ? ` + ${offer.coin_amount} coins` : ''}
            </span>
          </div>
        );
      } else if (offer.offer_type === 'coins') {
        return (
          <div className="flex items-center gap-1 text-primary">
            <Coins className="h-4 w-4" />
            <span className="font-medium">{offer.coin_amount} coins</span>
          </div>
        );
      }
      return null;
    };

    const profile = isReceived ? offer.from_profile : offer.to_profile;

    const getStatusBadge = () => {
      const statusColors: Record<string, string> = {
        pending: 'bg-yellow-100 text-yellow-800',
        accepted: 'bg-green-100 text-green-800',
        rejected: 'bg-red-100 text-red-800',
        countered: 'bg-blue-100 text-blue-800',
      };
      
      return (
        <span className={`text-xs px-2 py-1 rounded-full ${statusColors[offer.status] || 'bg-gray-100 text-gray-800'}`}>
          {offer.status === 'pending' ? 'Venter' :
           offer.status === 'accepted' ? 'Akseptert' :
           offer.status === 'rejected' ? 'Avslått' :
           offer.status === 'countered' ? 'Mottilbud' : offer.status}
        </span>
      );
    };

    return (
      <Card 
        className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
        onClick={() => navigate(`/offers/${offer.id}`)}
      >
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="flex-shrink-0">
              {offer.offer_items?.length > 0 ? (
                <div className="relative w-20 h-20">
                  <img
                    src={offer.offer_items[0]?.listing?.images?.[0] || '/placeholder.svg'}
                    alt={offer.offer_items[0]?.listing?.title}
                    className="w-full h-full object-cover rounded-lg"
                  />
                  {offer.offer_items.length > 1 && (
                    <div className="absolute -bottom-1 -right-1 bg-primary text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold">
                      +{offer.offer_items.length - 1}
                    </div>
                  )}
                </div>
              ) : (
                <img
                  src={offer.listing?.images?.[0] || '/placeholder.svg'}
                  alt={offer.listing?.title}
                  className="w-20 h-20 object-cover rounded-lg"
                />
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-1">
                <h3 className="font-semibold text-sm truncate">
                  {isReceived ? `Tilbud på: ${offer.listing?.title}` : `Tilbud til: ${offer.listing?.title}`}
                </h3>
                {getStatusBadge()}
              </div>
              
              <div className="flex items-center gap-2 mb-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={profile?.avatar_url} />
                  <AvatarFallback>{profile?.full_name?.[0]}</AvatarFallback>
                </Avatar>
                <span className="text-sm text-muted-foreground truncate">
                  {isReceived ? 'Fra' : 'Til'}: {profile?.full_name}
                </span>
              </div>
              
              {getOfferTypeDisplay()}
              
              {offer.message && (
                <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                  {offer.message}
                </p>
              )}
              
              <p className="text-xs text-muted-foreground mt-2">
                {new Date(offer.created_at).toLocaleDateString('no-NO')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-white border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Tilbud</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <Tabs defaultValue="received" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="received">
              Mottatt ({receivedOffers?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="sent">
              Sendt ({sentOffers?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="received" className="space-y-4 mt-4">
            {receivedLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : receivedOffers && receivedOffers.length > 0 ? (
              receivedOffers.map((offer: any) => (
                <OfferCard key={offer.id} offer={offer} isReceived={true} />
              ))
            ) : (
              <p className="text-center text-muted-foreground py-12">
                Ingen mottatte tilbud
              </p>
            )}
          </TabsContent>

          <TabsContent value="sent" className="space-y-4 mt-4">
            {sentLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : sentOffers && sentOffers.length > 0 ? (
              sentOffers.map((offer: any) => (
                <OfferCard key={offer.id} offer={offer} isReceived={false} />
              ))
            ) : (
              <p className="text-center text-muted-foreground py-12">
                Ingen sendte tilbud
              </p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default OffersPage;
