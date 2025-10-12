import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Minus, ArrowRightLeft, Coins } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import ToyCard from "@/components/ToyCard";

interface CounterOfferModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  originalOffer: any;
  offererId: string;
}

const CounterOfferModal = ({
  open,
  onOpenChange,
  originalOffer,
  offererId,
}: CounterOfferModalProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [selectedListings, setSelectedListings] = useState<string[]>([]);
  const [coinAmount, setCoinAmount] = useState(0);
  const [message, setMessage] = useState("");

  // Fetch original offer items
  const { data: originalOfferItems = [] } = useQuery({
    queryKey: ['original-offer-items', originalOffer?.id],
    queryFn: async () => {
      if (!originalOffer?.id) return [];
      const { data, error } = await supabase
        .from('offer_items')
        .select('*, listing:listings(*)')
        .eq('offer_id', originalOffer.id);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!originalOffer?.id && open,
  });

  // Fetch offerer's active listings
  const { data: offererListings = [] } = useQuery({
    queryKey: ['offerer-listings', offererId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', offererId)
        .eq('status', 'active');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!offererId && open,
  });

  // Fetch user's coins
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('coins')
        .eq('id', user?.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id && open,
  });

  const createCounterOfferMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("User not authenticated");
      if (selectedListings.length === 0) throw new Error("Please select at least one toy");

      // Create the counter-offer
      const { data: counterOffer, error: offerError } = await supabase
        .from('offers')
        .insert({
          from_user_id: user.id,
          to_user_id: offererId,
          listing_id: originalOffer.listing_id,
          offer_type: 'swap',
          coin_amount: coinAmount > 0 ? coinAmount : null,
          message: message || `Mottilbud på ditt forslag`,
          counter_offer_id: originalOffer.id,
        })
        .select()
        .single();

      if (offerError) throw offerError;

      // Create offer items for each selected listing
      const offerItems = selectedListings.map(listingId => ({
        offer_id: counterOffer.id,
        listing_id: listingId,
      }));

      const { error: itemsError } = await supabase
        .from('offer_items')
        .insert(offerItems);

      if (itemsError) throw itemsError;

      // Update original offer status
      await supabase
        .from('offers')
        .update({ status: 'countered' })
        .eq('id', originalOffer.id);

      // Create notification
      await supabase
        .from('notifications')
        .insert({
          user_id: offererId,
          type: 'offer',
          title: 'Mottilbud mottatt',
          message: 'Selgeren har foreslått en endring på ditt bytteforslag',
          link_url: `/offers/${counterOffer.id}`,
        });

      return counterOffer;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      queryClient.invalidateQueries({ queryKey: ['offer-detail'] });
      toast({
        title: "Mottilbud sendt!",
        description: "Kjøperen vil bli varslet om ditt forslag.",
      });
      handleClose();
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

  const handleClose = () => {
    setSelectedListings([]);
    setCoinAmount(0);
    setMessage("");
    onOpenChange(false);
  };

  const toggleListing = (listingId: string) => {
    setSelectedListings(prev =>
      prev.includes(listingId)
        ? prev.filter(id => id !== listingId)
        : [...prev, listingId]
    );
  };

  const handleSubmit = () => {
    if (selectedListings.length === 0) {
      toast({
        title: "Feil",
        description: "Velg minst en leke",
        variant: "destructive",
      });
      return;
    }

    if (coinAmount > (profile?.coins || 0)) {
      toast({
        title: "Ikke nok coins",
        description: "Du har ikke nok coins for dette tilbudet",
        variant: "destructive",
      });
      return;
    }

    createCounterOfferMutation.mutate();
  };

  const selectedListingsData = offererListings.filter(l => selectedListings.includes(l.id));

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto text-sm">
        <DialogHeader>
          <DialogTitle className="text-base md:text-xl">Foreslå endring</DialogTitle>
          <p className="text-xs text-muted-foreground mt-2">
            Velg leker fra kjøperens liste du vil bytte med
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Original Offer Preview */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-3 border-2 border-purple-200">
            <p className="text-xs md:text-sm font-semibold mb-2 text-center text-purple-700">
              Opprinnelig tilbud fra {originalOffer.from_profile?.full_name}
            </p>
            
            <div className="grid grid-cols-1 gap-3">
              {/* What they're offering */}
              {originalOfferItems.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="text-[10px] font-medium text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">
                      De tilbyr
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {originalOfferItems.map((item: any) => (
                      <div key={item.id} className="rounded-md bg-white shadow-sm overflow-hidden">
                        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-purple-200 via-purple-100 to-purple-50">
                          <img
                            src={item.listing?.images?.[0] || '/placeholder.svg'}
                            alt={item.listing?.title}
                            className="object-cover w-full h-full"
                          />
                        </div>
                        <div className="p-1.5">
                          <h4 className="font-bold text-gray-800 text-[11px] mb-0.5 line-clamp-1">
                            {item.listing?.title}
                          </h4>
                          {item.listing?.price && (
                            <div className="flex items-center gap-0.5 text-amber-600 font-semibold text-[10px]">
                              <Coins className="w-3 h-3" />
                              <span>{item.listing.price}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Coins if offered */}
              {originalOffer.coin_amount && originalOffer.coin_amount > 0 && (
                <div className="bg-white rounded-lg p-3 flex items-center justify-center gap-2">
                  <Coins className="h-5 w-5 text-amber-600" />
                  <span className="font-semibold text-amber-600">+ {originalOffer.coin_amount} coins</span>
                </div>
              )}

              {/* Arrow separator */}
              <div className="flex items-center justify-center py-2">
                <ArrowRightLeft className="h-6 w-6 text-purple-400 rotate-90" />
              </div>

              {/* What they want */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="text-xs font-medium text-green-600 bg-green-100 px-3 py-1 rounded-full">
                    De ønsker
                  </div>
                </div>
                <div className="rounded-md bg-white shadow-md overflow-hidden max-w-[200px] mx-auto">
                  <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-green-200 via-green-100 to-green-50">
                    <img
                      src={originalOffer.target_listing?.images?.[0] || '/placeholder.svg'}
                      alt={originalOffer.target_listing?.title}
                      className="object-cover w-full h-full"
                    />
                  </div>
                  <div className="p-2">
                    <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-2">
                      {originalOffer.target_listing?.title}
                    </h4>
                    {originalOffer.target_listing?.price && (
                      <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                        <Coins className="w-3 h-3" />
                        <span>{originalOffer.target_listing.price}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Message if provided */}
              {originalOffer.message && (
                <div className="bg-white rounded-lg p-3 border-l-4 border-purple-400">
                  <p className="text-xs font-medium text-purple-700 mb-1">Melding:</p>
                  <p className="text-xs text-gray-600 italic">"{originalOffer.message}"</p>
                </div>
              )}
            </div>
          </div>

          {/* Offerer's Listings */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">
                  Velg leker fra {originalOffer.from_profile?.full_name}s liste
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Velg hvilke leker du vil ha i stedet
                </p>
              </div>
              {selectedListings.length > 0 && (
                <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold">
                  {selectedListings.length} valgt
                </div>
              )}
            </div>

            {offererListings.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <p className="text-muted-foreground">
                  {originalOffer.from_profile?.full_name} har ingen andre leker tilgjengelig
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto p-2 bg-gray-50 rounded-lg">
                {offererListings.map((listing) => (
                  <div
                    key={listing.id}
                    onClick={() => toggleListing(listing.id)}
                    className={`relative cursor-pointer transition-all rounded-lg ${
                      selectedListings.includes(listing.id)
                        ? 'ring-4 ring-primary shadow-lg scale-105'
                        : 'hover:scale-102'
                    }`}
                  >
                    <ToyCard listing={listing} showPrice={true} />
                    {/* Selection Indicator */}
                    {selectedListings.includes(listing.id) && (
                      <div className="absolute top-2 right-2 bg-primary text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold shadow-lg">
                        ✓
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Preview if items selected */}
          {selectedListings.length > 0 && (
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4">
              <p className="text-sm font-semibold mb-3 text-center">Ditt mottilbud</p>
              <div className="grid grid-cols-1 gap-4">
                {/* What you want */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-xs font-medium text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                      Du ønsker
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedListingsData.map(listing => (
                      <div key={listing.id} className="rounded-md bg-white shadow-md overflow-hidden">
                        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
                          <img
                            src={listing.images[0] || '/placeholder.svg'}
                            alt={listing.title}
                            className="object-cover w-full h-full"
                          />
                        </div>
                        <div className="p-2">
                          <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1">
                            {listing.title}
                          </h4>
                          {listing.price && (
                            <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                              <Coins className="w-3 h-3" />
                              <span>{listing.price}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Arrow separator */}
                <div className="flex items-center justify-center py-2">
                  <ArrowRightLeft className="h-6 w-6 text-orange-400 rotate-90" />
                </div>

                {/* What they get */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-xs font-medium text-green-600 bg-green-100 px-3 py-1 rounded-full">
                      I stedet for
                    </div>
                  </div>
                  <div className="rounded-md bg-white shadow-md overflow-hidden max-w-[200px] mx-auto">
                    <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-green-200 via-green-100 to-green-50">
                      <img
                        src={originalOffer.target_listing?.images?.[0] || '/placeholder.svg'}
                        alt={originalOffer.target_listing?.title}
                        className="object-cover w-full h-full"
                      />
                    </div>
                    <div className="p-2">
                      <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-2">
                        {originalOffer.target_listing?.title}
                      </h4>
                      {originalOffer.target_listing?.price && (
                        <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                          <Coins className="w-3 h-3" />
                          <span>{originalOffer.target_listing.price}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Coins */}
          <div>
            <label className="text-xs font-medium">Be om ekstra coins (valgfritt)</label>
            <div className="flex items-center gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCoinAmount(Math.max(0, coinAmount - 10))}
              >
                <Minus className="h-3 w-3" />
              </Button>
              <div className="flex-1 text-center">
                <div className="text-xl md:text-2xl font-bold">{coinAmount}</div>
                <div className="text-[10px] text-muted-foreground">coins</div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCoinAmount(coinAmount + 10)}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Message */}
          <div>
            <label className="text-xs font-medium">Melding (valgfritt)</label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Forklart hvorfor du foreslår denne endringen..."
              className="mt-2 text-sm"
              rows={2}
            />
          </div>

          <div className="sticky bottom-0 bg-background border-t pt-3 flex justify-end gap-2 mt-3">
            <Button variant="outline" onClick={handleClose} size="sm">
              Avbryt
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createCounterOfferMutation.isPending || selectedListings.length === 0}
              size="sm"
            >
              {createCounterOfferMutation.isPending ? "Sender..." : "Send mottilbud"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CounterOfferModal;
