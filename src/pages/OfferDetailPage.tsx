import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Coins, MessageCircle, Check, X, Edit, Eye } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { markEntityNotificationsAsRead } from "@/lib/notificationHelpers";
import CounterOfferModal from "@/components/CounterOfferModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";

const OfferDetailPage = () => {
  const { offerId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCounterOffer, setShowCounterOffer] = useState(false);

  // Auto-mark related notifications as read when viewing this offer
  useEffect(() => {
    if (!user?.id || !offerId) return;
    markEntityNotificationsAsRead(user.id, "offer", offerId).then(() => {
      queryClient.invalidateQueries({ queryKey: ["unread-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    });
  }, [user?.id, offerId, queryClient]);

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
      
      return status;
    },
    onSuccess: (status) => {
      queryClient.invalidateQueries({ queryKey: ['offer-detail'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Oppdatert!",
        description: "Tilbudet er oppdatert",
      });
      
      // Navigate to arrange meeting page if accepted
      if (status === 'accepted') {
        navigate(`/arrange-meeting/${offerId}`);
      } else {
        navigate('/offers');
      }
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
      <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--offer-bg))]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--offer-bg))]">
        <p>Tilbud ikke funnet</p>
      </div>
    );
  }

  const isReceiver = offer.to_user_id === user?.id;
  const isPending = offer.status === 'pending';

  return (
    <div className="min-h-screen bg-[hsl(var(--offer-bg))] pb-20">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/offers')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-bold">Bytteforslag detaljer</h1>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {/* Main Content Card */}
        <Card className="bg-[hsl(var(--offer-card))] border-0 shadow-md">
          <CardContent className="p-6 space-y-6">
            {/* Offer from section */}
            <div>
              <h2 className="text-base font-bold mb-4">Tilbud fra {offer.from_profile?.full_name}</h2>
              <div className="flex items-center gap-3">
                <Avatar className="h-14 w-14 border-2 border-white shadow-sm">
                  <AvatarImage src={offer.from_profile?.avatar_url} />
                  <AvatarFallback className="bg-primary text-white font-semibold text-lg">
                    {offer.from_profile?.full_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-lg">{offer.from_profile?.full_name}</p>
                  <p className="text-sm text-muted-foreground">
                    Ønsker å bytte for din <span className="font-medium text-foreground">{offer.target_listing?.title}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Items Offered */}
            <div>
              <h3 className="text-base font-bold mb-3">Leker som tilbys</h3>
              <div className="grid grid-cols-2 gap-3">
                {offerItems.map((item: any) => (
                  <div 
                    key={item.id} 
                    className="relative cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => navigate(`/listing/${item.listing?.id}`)}
                  >
                    <img
                      src={item.listing?.images?.[0] || '/placeholder.svg'}
                      alt={item.listing?.title}
                      className="w-full h-32 object-cover rounded-xl"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent rounded-b-xl p-2">
                      <p className="text-white text-sm font-medium truncate">{item.listing?.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Coins Section */}
            {offer.coin_amount && offer.coin_amount > 0 && (
              <div className="bg-primary/10 rounded-xl p-4 flex items-center gap-3">
                <div className="bg-primary/20 p-3 rounded-full">
                  <Coins className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Mynter inkludert</p>
                  <p className="text-lg font-bold">{offer.coin_amount} coins</p>
                </div>
              </div>
            )}

            {/* Message Section */}
            {offer.message && (
              <div className="bg-blue-50 rounded-xl p-4 flex gap-3">
                <div className="bg-blue-100 p-3 rounded-full h-fit">
                  <MessageCircle className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-blue-900 mb-1">Melding</p>
                  <p className="text-sm text-blue-800">{offer.message}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        {isReceiver && isPending && (
          <div className="space-y-3">
            <Button
              onClick={() => updateOfferMutation.mutate('accepted')}
              disabled={updateOfferMutation.isPending}
              className="w-full h-14 text-lg font-bold bg-[#2196F3] hover:bg-[#1976D2] text-white rounded-2xl shadow-lg"
              size="lg"
            >
              <Check className="mr-2 h-6 w-6" />
              Godta
            </Button>
            <Button
              onClick={() => updateOfferMutation.mutate('rejected')}
              disabled={updateOfferMutation.isPending}
              variant="outline"
              className="w-full h-14 text-lg font-bold bg-[hsl(var(--offer-decline))] hover:bg-[hsl(var(--offer-decline))]/90 text-white border-0 rounded-2xl shadow-lg"
              size="lg"
            >
              <X className="mr-2 h-6 w-6" />
              Avslå
            </Button>
            <Button
              onClick={() => setShowCounterOffer(true)}
              variant="outline"
              className="w-full h-14 text-lg font-bold bg-white hover:bg-gray-50 text-foreground border-2 border-border rounded-2xl"
              size="lg"
            >
              <Edit className="mr-2 h-6 w-6" />
              Svar med endringer
            </Button>
            <Button
              onClick={() => navigate(`/profile/${offer.from_user_id}`)}
              variant="outline"
              className="w-full h-14 text-lg font-bold bg-white hover:bg-gray-50 text-foreground border-2 border-border rounded-2xl"
              size="lg"
            >
              <Eye className="mr-2 h-6 w-6" />
              Se {offer.from_profile?.full_name}s leker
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
