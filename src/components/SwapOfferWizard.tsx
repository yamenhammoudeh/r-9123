import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, Plus, Minus, ArrowRightLeft, Check, Info } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface SwapOfferWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetListingId: string;
  sellerId: string;
  listingTitle: string;
}

const SwapOfferWizard = ({
  open,
  onOpenChange,
  targetListingId,
  sellerId,
  listingTitle,
}: SwapOfferWizardProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedListings, setSelectedListings] = useState<string[]>([]);
  const [coinAmount, setCoinAmount] = useState(0);
  const [message, setMessage] = useState("");
  const [viewingListingId, setViewingListingId] = useState<string | null>(null);

  // Fetch user's active listings
  const { data: userListings = [] } = useQuery({
    queryKey: ['user-listings', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'active')
        .neq('id', targetListingId);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && open,
  });

  // Fetch target listing details
  const { data: targetListing } = useQuery({
    queryKey: ['target-listing', targetListingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('price, listing_type')
        .eq('id', targetListingId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!targetListingId && open,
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

  // Fetch viewing listing details
  const { data: viewingListing } = useQuery({
    queryKey: ['viewing-listing', viewingListingId],
    queryFn: async () => {
      if (!viewingListingId) return null;
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('id', viewingListingId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!viewingListingId,
  });

  const createOfferMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("User not authenticated");
      if (selectedListings.length === 0) throw new Error("Please select at least one toy");

      // Create the offer
      const { data: offer, error: offerError } = await supabase
        .from('offers')
        .insert({
          from_user_id: user.id,
          to_user_id: sellerId,
          listing_id: targetListingId,
          offer_type: 'swap',
          coin_amount: coinAmount > 0 ? coinAmount : null,
          message: message || null,
        })
        .select()
        .single();

      if (offerError) throw offerError;

      // Create offer items for each selected listing
      const offerItems = selectedListings.map(listingId => ({
        offer_id: offer.id,
        listing_id: listingId,
      }));

      const { error: itemsError } = await supabase
        .from('offer_items')
        .insert(offerItems);

      if (itemsError) throw itemsError;

      // Create notification
      await supabase
        .from('notifications')
        .insert({
          user_id: sellerId,
          type: 'offer',
          title: 'Nytt bytteforslag',
          message: `Du har mottatt et bytteforslag på "${listingTitle}"`,
          link_url: `/offers`,
        });

      return offer;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Bytteforslag sendt!",
        description: "Selgeren vil bli varslet om ditt forslag.",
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
    setStep(1);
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

    createOfferMutation.mutate();
  };

  const selectedListingsData = userListings.filter(l => selectedListings.includes(l.id));
  
  // Calculate total value in coins
  const totalCoins = selectedListingsData.reduce((sum, listing) => {
    return sum + (listing.price || 0);
  }, 0);

  // Calculate target listing price and difference
  const targetPrice = targetListing?.price || 0;
  const priceDifference = targetPrice - totalCoins;
  const percentageReached = targetPrice > 0 ? Math.min((totalCoins / targetPrice) * 100, 100) : 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Foreslå bytte</DialogTitle>
          
          {/* Progress Bar */}
          <div className="flex items-center gap-2 mt-4">
            <div className={`flex-1 h-2 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-gray-200'}`} />
            <div className={`flex-1 h-2 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-gray-200'}`} />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>Velg leker</span>
            <span>Detaljer</span>
          </div>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4 px-1">
            <p className="text-sm text-muted-foreground">
              Velg en eller flere leker du vil bytte med "{listingTitle}"
            </p>

            {userListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Du har ingen aktive leker å bytte med
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-[65vh] overflow-y-auto pr-2 pl-1">
                {userListings.map((listing) => {
                  const isSelected = selectedListings.includes(listing.id);
                  return (
                    <div
                      key={listing.id}
                      onClick={() => toggleListing(listing.id)}
                      className={cn(
                        "relative rounded-md bg-white shadow-md cursor-pointer transition-all duration-300 hover:shadow-lg overflow-hidden h-fit",
                        isSelected && "ring-2 ring-primary ring-offset-2"
                      )}
                    >
                      {/* Selection Checkbox Overlay */}
                      {isSelected && (
                        <div className="absolute top-2 right-2 z-10 bg-primary text-primary-foreground rounded-full p-1 shadow-lg">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                      
                      {/* Image */}
                      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50 group">
                        <img
                          src={listing.images?.[0] || '/placeholder.svg'}
                          alt={listing.title}
                          className="object-cover w-full h-full"
                        />
                        {/* Info Button */}
                        <Button
                          variant="outline"
                          size="icon"
                          className="absolute bottom-2 left-2 bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-8 w-8 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingListingId(listing.id);
                          }}
                        >
                          <Info className="h-4 w-4 text-gray-800" />
                        </Button>
                      </div>
                      
                      {/* Content */}
                      <div className="p-2">
                        <h3 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1">
                          {listing.title}
                        </h3>
                        <div className="flex items-center justify-between text-[10px] text-gray-500 mt-1">
                          <p className="text-xs font-bold text-green-600">
                            {listing.price || 0} 💰
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total Value Display */}
            {selectedListings.length > 0 && (
              <div className="sticky bottom-0 bg-background border-t-2 border-green-300 pt-4 mt-4">
                <div className="bg-gradient-to-r from-green-50 to-emerald-100 rounded-lg p-4 space-y-3">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700">
                      <span>Dine leker</span>
                      <span>Målet</span>
                    </div>
                    <div className="relative h-6 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="absolute h-full bg-gradient-to-r from-green-400 to-emerald-500 transition-all duration-500 flex items-center justify-end pr-2"
                        style={{ width: `${percentageReached}%` }}
                      >
                        {percentageReached > 15 && (
                          <span className="text-white text-xs font-bold">
                            {Math.round(percentageReached)}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Value Display */}
                  <div className="flex items-center justify-between">
                  <div className="text-center">
                    <div className="text-xs text-gray-600">Ditt tilbud</div>
                    <div className="text-2xl font-bold text-green-600">{totalCoins} 💰</div>
                  </div>
                    
                    <div className="text-center px-4">
                      {priceDifference > 0 ? (
                        <>
                          <div className="text-xs text-orange-600 font-medium">Mangler</div>
                          <div className="text-xl font-bold text-orange-600">-{priceDifference}</div>
                        </>
                      ) : priceDifference < 0 ? (
                        <>
                          <div className="text-xs text-emerald-600 font-medium">Over målet!</div>
                          <div className="text-xl font-bold text-emerald-600">+{Math.abs(priceDifference)}</div>
                        </>
                      ) : (
                        <>
                          <div className="text-xs text-green-600 font-medium">Perfekt!</div>
                          <div className="text-xl font-bold text-green-600">✓</div>
                        </>
                      )}
                    </div>
                    
                  <div className="text-center">
                    <div className="text-xs text-gray-600">Ønsket leke</div>
                    <div className="text-2xl font-bold text-gray-800">{targetPrice} 💰</div>
                  </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={handleClose}>
                Avbryt
              </Button>
              <Button
                onClick={() => setStep(2)}
                disabled={selectedListings.length === 0}
              >
                Neste <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {/* Swap Preview */}
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4">
              <p className="text-sm font-semibold mb-4 text-gray-700">Oppsummering av bytte:</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* What you're giving */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-xs font-medium text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                      Du gir
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedListingsData.map(l => (
                      <div 
                        key={l.id} 
                        className="rounded-md bg-white shadow-md overflow-hidden"
                      >
                        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
                          <img
                            src={l.images[0]}
                            alt={l.title}
                            className="object-cover w-full h-full"
                          />
                        </div>
                        <div className="p-2">
                          <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1">
                            {l.title}
                          </h4>
                          <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                            <span>{l.price} 💰</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Arrow separator */}
                <div className="hidden md:flex items-center justify-center">
                  <ArrowRightLeft className="h-8 w-8 text-orange-400" />
                </div>
                <div className="md:hidden flex items-center justify-center py-2">
                  <ArrowRightLeft className="h-6 w-6 text-orange-400 rotate-90" />
                </div>
                
                {/* What you're getting */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-xs font-medium text-green-600 bg-green-100 px-3 py-1 rounded-full">
                      Du får
                    </div>
                  </div>
                  <div className="rounded-md bg-white shadow-md overflow-hidden max-w-[200px]">
                    <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-green-200 via-green-100 to-green-50">
                      <div className="w-full h-full flex items-center justify-center text-4xl">
                        🎁
                      </div>
                    </div>
                    <div className="p-2">
                      <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-2">
                        {listingTitle}
                      </h4>
                      <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                        <span>{targetPrice} 💰</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Coins */}
            <div>
              <label className="text-sm font-medium">Legg til 💰 (valgfritt)</label>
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
                  <div className="text-2xl font-bold">{coinAmount} 💰</div>
                  <div className="text-xs text-muted-foreground">
                    Tilgjengelig: {profile?.coins || 0} 💰
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setCoinAmount(Math.min(profile?.coins || 0, coinAmount + 10))}
                  disabled={coinAmount >= (profile?.coins || 0)}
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
                placeholder="Skriv en melding til selgeren..."
                className="mt-2"
                rows={3}
              />
            </div>

            <div className="flex justify-between gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Tilbake
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createOfferMutation.isPending}
              >
                {createOfferMutation.isPending ? "Sender..." : "Send tilbud"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>

      {/* Listing Details Dialog */}
      <Dialog open={!!viewingListingId} onOpenChange={() => setViewingListingId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Produktdetaljer</DialogTitle>
          </DialogHeader>
          
          {viewingListing && (
            <div className="space-y-4">
              {/* Image */}
              <div className="relative aspect-square overflow-hidden rounded-lg bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
                <img
                  src={viewingListing.images?.[0] || '/placeholder.svg'}
                  alt={viewingListing.title}
                  className="object-cover w-full h-full"
                />
              </div>

              {/* Title and Type */}
              <div>
                <h3 className="text-xl font-bold text-gray-800">{viewingListing.title}</h3>
                <div className="flex gap-2 mt-2">
                  <Badge variant="secondary">
                    {viewingListing.listing_type === 'swap' ? 'Bytte' : viewingListing.listing_type === 'sell' ? 'Salg' : 'Gratis'}
                  </Badge>
                  {viewingListing.condition && (
                    <Badge variant="outline">{viewingListing.condition}</Badge>
                  )}
                </div>
              </div>

              {/* Price */}
              {viewingListing.price && (
                <div className="bg-green-50 rounded-lg p-3">
                  <p className="text-sm text-gray-600">Verdi</p>
                  <p className="text-2xl font-bold text-green-600">{viewingListing.price} 💰</p>
                </div>
              )}

              {/* Description */}
              {viewingListing.description && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">Beskrivelse</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {viewingListing.description}
                  </p>
                </div>
              )}

              {/* Category */}
              {viewingListing.category && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">Kategori</h4>
                  <Badge>{viewingListing.category}</Badge>
                </div>
              )}

              {/* Location */}
              {viewingListing.location && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">Plassering</h4>
                  <p className="text-sm text-muted-foreground">{viewingListing.location}</p>
                </div>
              )}

              {/* Close Button */}
              <Button 
                className="w-full" 
                onClick={() => setViewingListingId(null)}
              >
                Lukk
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};

export default SwapOfferWizard;
