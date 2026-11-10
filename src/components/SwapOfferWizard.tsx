import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, Plus, Minus, ArrowRightLeft, Check, Info, Sparkles, Camera, Coins } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import emptySwapIllustration from "@/assets/empty-swap-illustration.jpg";
import { playRetroSuccessSound, playRetroHappySound } from "@/lib/soundEffects";
import { useEffect, useRef } from "react";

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
  const [showGoalAnimation, setShowGoalAnimation] = useState(false);
  const previousPercentageRef = useRef(0);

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
        .select('*')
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
    const wasSelected = selectedListings.includes(listingId);
    setSelectedListings(prev =>
      prev.includes(listingId)
        ? prev.filter(id => id !== listingId)
        : [...prev, listingId]
    );
    
    if (!wasSelected) {
      playRetroSuccessSound();
    }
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
  
  // Check if goal is reached
  useEffect(() => {
    if (percentageReached >= 100 && previousPercentageRef.current < 100) {
      playRetroHappySound();
      setShowGoalAnimation(true);
      setTimeout(() => setShowGoalAnimation(false), 2000);
    }
    previousPercentageRef.current = percentageReached;
  }, [percentageReached]);

  return (
    <Dialog open={open} onOpenChange={(v) => v ? setStep(1) : handleClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto text-sm">
        <DialogHeader>
          <DialogTitle className="text-base md:text-xl">Foreslå bytte</DialogTitle>
          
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
          <div className="space-y-2 px-1 flex flex-col h-full">
            <p className="text-xs text-muted-foreground">
              Velg en eller flere leker du vil bytte med "{listingTitle}"
            </p>

            {/* Sticky Summary Bar + Next Button */}
            {selectedListings.length > 0 && (
              <div className="sticky top-0 bg-background z-10 space-y-2 pb-2">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded p-2 border border-green-200 shadow-sm">
                  {showGoalAnimation && (
                    <div className="absolute inset-0 flex items-center justify-center bg-green-500/20 rounded animate-pulse z-20">
                      <Sparkles className="h-6 w-6 text-green-600 animate-bounce" />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-[9px] font-medium text-gray-600 mb-1">
                        <span>Dine leker</span>
                        <span>Målet</span>
                      </div>
                      <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="absolute h-full bg-gradient-to-r from-green-400 to-emerald-500 transition-all duration-500 flex items-center justify-center"
                          style={{ width: `${percentageReached}%` }}
                        >
                          {percentageReached > 20 && (
                            <span className="text-white text-[8px] font-bold">
                              {Math.round(percentageReached)}%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[9px]">
                      <div className="text-center">
                        <div className="text-green-600 font-bold text-sm">{totalCoins}💰</div>
                      </div>
                      <div className="text-gray-400">→</div>
                      <div className="text-center">
                        <div className="text-gray-800 font-bold text-sm">{targetPrice}💰</div>
                      </div>
                      {priceDifference !== 0 && (
                        <div className={cn(
                          "font-semibold text-[9px]",
                          priceDifference > 0 ? "text-orange-600" : "text-emerald-600"
                        )}>
                          {priceDifference > 0 ? `−${priceDifference}` : `+${Math.abs(priceDifference)}`}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <Button
                  onClick={() => setStep(2)}
                  className="w-full"
                  size="sm"
                >
                  Neste <ArrowRight className="ml-2 h-3 w-3" />
                </Button>
              </div>
            )}

            {userListings.length === 0 ? (
              <div className="flex flex-col items-center text-center gap-3 py-2 overflow-y-auto">
                <div className="relative w-full max-w-xs">
                  <img
                    src={emptySwapIllustration}
                    alt="Ta bilde av leken din med mobilen"
                    width={1024}
                    height={768}
                    className="w-full rounded-3xl shadow-lg shadow-primary/20 animate-fade-in"
                  />
                  <span className="absolute -top-2 -right-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground shadow-md animate-bounce">
                    Tar 1 min!
                  </span>
                </div>
                <h3 className="text-lg font-bold">Du har ingen leker å bytte med ennå</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Ta et bilde av en leke du ikke bruker lenger, så skriver AI annonsen for deg. Eller fyll på med mynter og kjøp leken med en gang.
                </p>
                <div className="grid w-full gap-2 mt-1">
                  <Button
                    onClick={() => { onOpenChange(false); navigate('/add'); }}
                    className="h-12 gap-2"
                  >
                    <Camera className="h-5 w-5" /> Ta bilde og legg ut en leke
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => { onOpenChange(false); navigate('/buy-coins'); }}
                    className="h-12 gap-2"
                  >
                    <Coins className="h-5 w-5" /> Fyll på mynter og kjøp leken
                  </Button>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-muted-foreground pt-1">
                  <span>📸 Ta bilde</span><span>✨ AI skriver</span><span>🔄 Bytt</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 overflow-y-auto pr-2 pl-1 flex-1">
                {userListings.map((listing) => {
                  const isSelected = selectedListings.includes(listing.id);
                  return (
                    <div
                      key={listing.id}
                      onClick={() => toggleListing(listing.id)}
                      className={cn(
                        "relative rounded bg-white shadow-md cursor-pointer transition-all duration-300 hover:shadow-lg overflow-hidden h-fit",
                        isSelected && "ring-2 ring-primary ring-offset-2"
                      )}
                    >
                      {/* Selection Checkbox Overlay */}
                      {isSelected && (
                        <div className="absolute top-2 right-2 z-10 bg-primary text-primary-foreground rounded-full p-1 shadow-lg">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                      
                      {/* Image with Price Overlay */}
                      <div className="relative aspect-[3/2] overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50 group">
                        <img
                          src={listing.images?.[0] || '/placeholder.svg'}
                          alt={listing.title}
                          className="object-cover w-full h-full"
                        />
                        
                        {/* Price Badge on Image */}
                        <div className="absolute top-2 left-2 bg-green-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold shadow-lg">
                          {listing.price || 0} 💰
                        </div>
                        
                        {/* Info Button - alltid synlig på mobil */}
                        <Button
                          variant="outline"
                          size="icon"
                          className="absolute bottom-1.5 left-1.5 bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-7 w-7 backdrop-blur-sm md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingListingId(listing.id);
                          }}
                        >
                          <Info className="h-3 w-3 text-gray-800" />
                        </Button>
                      </div>
                      
                      {/* Compact Title */}
                      <div className="p-1">
                        <h3 className="font-bold text-gray-800 text-[10px] line-clamp-1">
                          {listing.title}
                        </h3>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

        {step === 2 && (
          <div className="space-y-2">
            {/* Compact Swap Preview */}
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg p-2">
              <p className="text-[10px] font-semibold mb-2 text-gray-700">Oppsummering av bytte:</p>
              
              <div className="flex items-center gap-2">
                {/* What you're giving */}
                <div className="flex-1">
                  <div className="text-[9px] font-medium text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-full mb-1 inline-block">
                    Du gir
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {selectedListingsData.map(l => (
                      <div 
                        key={l.id} 
                        className="rounded bg-white shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => setViewingListingId(l.id)}
                      >
                        <div className="relative h-24 overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
                          <img
                            src={l.images[0]}
                            alt={l.title}
                            className="object-cover w-full h-full"
                          />
                          <div className="absolute top-1 left-1 bg-green-600 text-white px-1.5 py-0.5 rounded-full text-[8px] font-bold shadow-lg">
                            {l.price} 💰
                          </div>
                        </div>
                        <div className="p-1">
                          <h4 className="font-bold text-gray-800 text-[9px] line-clamp-1">
                            {l.title}
                          </h4>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Arrow separator */}
                <ArrowRightLeft className="h-5 w-5 text-orange-400 rotate-90 flex-shrink-0" />
                
                {/* What you're getting */}
                <div className="flex-1">
                  <div className="text-[9px] font-medium text-green-600 bg-green-100 px-1.5 py-0.5 rounded-full mb-1 inline-block">
                    Du får
                  </div>
                  <div 
                    className="rounded bg-white shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setViewingListingId(targetListingId)}
                  >
                    <div className="relative h-24 overflow-hidden bg-gradient-to-br from-green-200 via-green-100 to-green-50">
                      <img
                        src={targetListing?.images?.[0] || '/placeholder.svg'}
                        alt={listingTitle}
                        className="object-cover w-full h-full"
                      />
                      <div className="absolute top-1 left-1 bg-green-600 text-white px-1.5 py-0.5 rounded-full text-[8px] font-bold shadow-lg">
                        {targetPrice} 💰
                      </div>
                    </div>
                    <div className="p-1">
                      <h4 className="font-bold text-gray-800 text-[9px] line-clamp-1">
                        {listingTitle}
                      </h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Coins */}
            <div>
              <label className="text-[10px] font-medium">Legg til 💰 (valgfritt)</label>
              <div className="flex items-center gap-2 mt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setCoinAmount(Math.max(0, coinAmount - 10))}
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <div className="flex-1 text-center">
                  <div className="text-lg font-bold">{coinAmount} 💰</div>
                  <div className="text-[8px] text-muted-foreground">
                    Tilgjengelig: {profile?.coins || 0} 💰
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setCoinAmount(Math.min(profile?.coins || 0, coinAmount + 10))}
                  disabled={coinAmount >= (profile?.coins || 0)}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Compact Message */}
            <div>
              <label className="text-[10px] font-medium">Melding (valgfritt)</label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Skriv en melding til selgeren..."
                className="mt-1 text-xs"
                rows={2}
              />
            </div>

            <div className="flex justify-between gap-2 pt-2">
              <Button variant="outline" onClick={() => setStep(1)} size="sm">
                <ArrowLeft className="mr-2 h-3 w-3" /> Tilbake
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createOfferMutation.isPending}
                size="sm"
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
