import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Minus, ArrowRightLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Foreslå endring</DialogTitle>
          <p className="text-sm text-muted-foreground mt-2">
            Velg leker fra kjøperens liste du vil bytte med
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Offer Preview */}
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Opprinnelig tilbud:</p>
            <div className="flex items-center gap-2 text-xs">
              <span>De ønsker: {originalOffer.target_listing?.title}</span>
            </div>
          </div>

          {/* Offerer's Listings */}
          {offererListings.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Kjøperen har ingen andre leker tilgjengelig
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto">
              {offererListings.map((listing) => (
                <div
                  key={listing.id}
                  onClick={() => toggleListing(listing.id)}
                  className={`relative rounded-lg border-2 cursor-pointer transition-all ${
                    selectedListings.includes(listing.id)
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="p-2">
                    <img
                      src={listing.images[0] || '/placeholder.svg'}
                      alt={listing.title}
                      className="w-full h-32 object-cover rounded-md"
                    />
                    <p className="mt-2 text-sm font-medium truncate">{listing.title}</p>
                  </div>
                  <Checkbox
                    checked={selectedListings.includes(listing.id)}
                    className="absolute top-3 right-3 bg-white"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Preview if items selected */}
          {selectedListings.length > 0 && (
            <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg p-4">
              <p className="text-sm font-medium mb-3">Ditt mottilbud:</p>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-1">Du ønsker:</div>
                  <div className="space-y-1">
                    {selectedListingsData.map(l => (
                      <div key={l.id} className="flex items-center gap-2 bg-white rounded p-2">
                        <img src={l.images[0]} alt={l.title} className="w-10 h-10 object-cover rounded" />
                        <span className="text-xs font-medium truncate flex-1">{l.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <ArrowRightLeft className="h-6 w-6 text-primary flex-shrink-0" />
                
                <div className="flex-1">
                  <div className="text-xs text-muted-foreground mb-1">I stedet for:</div>
                  <div className="bg-white rounded p-2">
                    <span className="text-xs font-medium">{originalOffer.target_listing?.title}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Coins */}
          <div>
            <label className="text-sm font-medium">Be om ekstra coins (valgfritt)</label>
            <div className="flex items-center gap-3 mt-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setCoinAmount(Math.max(0, coinAmount - 10))}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <div className="flex-1 text-center">
                <div className="text-2xl font-bold">{coinAmount}</div>
                <div className="text-xs text-muted-foreground">coins</div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setCoinAmount(coinAmount + 10)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Message */}
          <div>
            <label className="text-sm font-medium">Melding (valgfritt)</label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Forklart hvorfor du foreslår denne endringen..."
              className="mt-2"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={handleClose}>
              Avbryt
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createCounterOfferMutation.isPending || selectedListings.length === 0}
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
