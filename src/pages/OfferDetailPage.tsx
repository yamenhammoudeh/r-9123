import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRightLeft, Coins, Check, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";
import CounterOfferModal from "@/components/CounterOfferModal";

const OfferDetailPage = () => {
  const { offerId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCounterOffer, setShowCounterOffer] = useState(false);

  const { data: offer, isLoading } = useQuery({
    queryKey: ['offer-detail', offerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_profile:profiles!offers_from_user_id_fkey(id, full_name, avatar_url),
          to_profile:profiles!offers_to_user_id_fkey(id, full_name, avatar_url),
          target_listing:listings!offers_listing_id_fkey(id, title, images)
        `)
        .eq('id', offerId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!offerId,
  });

  const { data: offerItems = [] } = useQuery({
    queryKey: ['offer-items', offerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offer_items')
        .select(`
          *,
          listing:listings(*)
        `)
        .eq('offer_id', offerId);

      if (error) throw error;
      return data || [];
    },
    enabled: !!offerId,
  });

  const updateOfferMutation = useMutation({
    mutationFn: async (status: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status })
        .eq('id', offerId);

      if (error) throw error;

      await supabase
        .from('notifications')
        .insert({
          user_id: offer?.from_user_id,
          type: 'offer',
          title: status === 'accepted' ? 'Tilbud akseptert!' : 'Tilbud avslått',
          message: `Ditt bytteforslag ${status === 'accepted' ? 'ble akseptert' : 'ble avslått'}`,
          link_url: `/offers`,
        });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offer-detail'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Oppdatert!",
        description: "Tilbudet er oppdatert",
      });
      navigate('/offers');
    },
    onError: (error: Error) => {
      toast({
        title: "Feil",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Tilbud ikke funnet</p>
      </div>
    );
  }

  const isReceiver = offer.to_user_id === user?.id;
  const isPending = offer.status === 'pending';

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/offers')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-lg font-semibold">Bytteforslag</h1>
              <p className="text-xs text-muted-foreground">
                Status: <span className="capitalize">{offer.status}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Swap Visual */}
        <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-xl p-6">
          <div className="flex items-center gap-4">
            {/* Offered Items */}
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-2">
                {isReceiver ? "De tilbyr:" : "Du tilbyr:"}
              </p>
              <div className="space-y-2">
                {offerItems.map((item: any) => (
                  <div key={item.id} className="bg-white rounded-lg p-3 flex items-center gap-3">
                    <img
                      src={item.listing.images[0] || '/placeholder.svg'}
                      alt={item.listing.title}
                      className="w-16 h-16 object-cover rounded-md"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.listing.title}</p>
                      <p className="text-xs text-muted-foreground">{item.listing.condition}</p>
                    </div>
                  </div>
                ))}
                {offer.coin_amount && offer.coin_amount > 0 && (
                  <div className="bg-white rounded-lg p-3 flex items-center gap-3">
                    <div className="w-16 h-16 bg-primary/10 rounded-md flex items-center justify-center">
                      <Coins className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{offer.coin_amount} Coins</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <ArrowRightLeft className="h-8 w-8 text-primary flex-shrink-0" />

            {/* Requested Item */}
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-2">
                {isReceiver ? "Du gir:" : "Du får:"}
              </p>
              <div className="bg-white rounded-lg p-3 flex items-center gap-3">
                <img
                  src={offer.target_listing?.images[0] || '/placeholder.svg'}
                  alt={offer.target_listing?.title}
                  className="w-16 h-16 object-cover rounded-md"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{offer.target_listing?.title}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Message */}
        {offer.message && (
          <div className="bg-white rounded-xl p-4 border">
            <p className="text-sm font-medium mb-2">Melding:</p>
            <p className="text-sm text-muted-foreground">{offer.message}</p>
          </div>
        )}

        {/* Sender Info */}
        <div className="bg-white rounded-xl p-4 border">
          <p className="text-sm font-medium mb-3">
            {isReceiver ? "Fra:" : "Til:"}
          </p>
          <div className="flex items-center gap-3">
            <img
              src={isReceiver ? offer.from_profile?.avatar_url : offer.to_profile?.avatar_url || '/placeholder.svg'}
              alt="Avatar"
              className="w-10 h-10 rounded-full object-cover"
            />
            <p className="font-medium">
              {isReceiver ? offer.from_profile?.full_name : offer.to_profile?.full_name}
            </p>
          </div>
        </div>

        {/* Actions */}
        {isReceiver && isPending && (
          <div className="space-y-3">
            <Button
              onClick={() => updateOfferMutation.mutate('accepted')}
              disabled={updateOfferMutation.isPending}
              className="w-full"
              size="lg"
            >
              <Check className="mr-2 h-5 w-5" />
              Aksepter tilbud
            </Button>
            <Button
              onClick={() => setShowCounterOffer(true)}
              variant="outline"
              className="w-full"
              size="lg"
            >
              <ArrowRightLeft className="mr-2 h-5 w-5" />
              Foreslå endring
            </Button>
            <Button
              onClick={() => updateOfferMutation.mutate('rejected')}
              disabled={updateOfferMutation.isPending}
              variant="destructive"
              className="w-full"
              size="lg"
            >
              <X className="mr-2 h-5 w-5" />
              Avslå tilbud
            </Button>
          </div>
        )}
      </div>

      <CounterOfferModal
        open={showCounterOffer}
        onOpenChange={setShowCounterOffer}
        originalOffer={offer}
        offererId={offer.from_user_id}
      />
    </div>
  );
};

export default OfferDetailPage;
