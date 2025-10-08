import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { nb } from "date-fns/locale";

const OffersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: receivedOffers } = useQuery({
    queryKey: ['offers-received', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_profile:profiles!offers_from_user_id_fkey(full_name, avatar_url),
          listing:listings!offers_listing_id_fkey(title, images),
          swap_listing:listings!offers_swap_listing_id_fkey(title, images)
        `)
        .eq('to_user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const { data: sentOffers } = useQuery({
    queryKey: ['offers-sent', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          to_profile:profiles!offers_to_user_id_fkey(full_name, avatar_url),
          listing:listings!offers_listing_id_fkey(title, images),
          swap_listing:listings!offers_swap_listing_id_fkey(title, images)
        `)
        .eq('from_user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const updateOfferMutation = useMutation({
    mutationFn: async ({ offerId, status }: { offerId: string; status: 'accepted' | 'rejected' }) => {
      const { error } = await supabase
        .from('offers')
        .update({ status })
        .eq('id', offerId);

      if (error) throw error;

      // Get offer details to send notification
      const { data: offer } = await supabase
        .from('offers')
        .select('*, listing:listings!offers_listing_id_fkey(title), from_user_id')
        .eq('id', offerId)
        .single();

      if (offer) {
        await supabase
          .from('notifications')
          .insert({
            user_id: offer.from_user_id,
            type: status === 'accepted' ? 'offer_accepted' : 'offer_rejected',
            title: status === 'accepted' ? 'Tilbud akseptert!' : 'Tilbud avvist',
            message: `Ditt tilbud på "${offer.listing?.title}" ble ${status === 'accepted' ? 'akseptert' : 'avvist'}`,
            link_url: `/listing/${offer.listing_id}`
          });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Oppdatert!",
        description: "Tilbudet er oppdatert"
      });
    }
  });

  const OfferCard = ({ offer, isReceived }: { offer: any; isReceived: boolean }) => {
    const profile = isReceived ? offer.from_profile : offer.to_profile;
    
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            {offer.listing?.images?.[0] && (
              <img
                src={offer.listing.images[0]}
                alt={offer.listing.title}
                className="w-20 h-20 object-cover rounded"
              />
            )}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold">{offer.listing?.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {isReceived ? 'Fra' : 'Til'}: {profile?.full_name}
                  </p>
                </div>
                <Badge variant={
                  offer.status === 'accepted' ? 'default' :
                  offer.status === 'rejected' ? 'destructive' :
                  offer.status === 'expired' ? 'secondary' : 'outline'
                }>
                  {offer.status === 'accepted' ? 'Akseptert' :
                   offer.status === 'rejected' ? 'Avvist' :
                   offer.status === 'expired' ? 'Utløpt' : 'Venter'}
                </Badge>
              </div>

              <div className="space-y-1 mb-2">
                {offer.offer_type === 'coins' ? (
                  <p className="text-sm">
                    <strong>Tilbud:</strong> {offer.coin_amount} mynter
                  </p>
                ) : (
                  <p className="text-sm">
                    <strong>Bytte med:</strong> {offer.swap_listing?.title}
                  </p>
                )}
                {offer.message && (
                  <p className="text-sm text-muted-foreground">
                    "{offer.message}"
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(offer.created_at), {
                    addSuffix: true,
                    locale: nb
                  })}
                </p>
              </div>

              {isReceived && offer.status === 'pending' && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => updateOfferMutation.mutate({ offerId: offer.id, status: 'accepted' })}
                  >
                    <Check className="h-4 w-4 mr-1" />
                    Aksepter
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => updateOfferMutation.mutate({ offerId: offer.id, status: 'rejected' })}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Avvis
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Tilbud</h1>
        </div>
      </div>

      <div className="container py-6">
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
            {receivedOffers && receivedOffers.length > 0 ? (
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
            {sentOffers && sentOffers.length > 0 ? (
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
