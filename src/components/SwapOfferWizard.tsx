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
import { SwapCelebration } from "@/components/fun/SwapCelebration";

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
  const [deadlineHours, setDeadlineHours] = useState(24);
  const [viewingListingId, setViewingListingId] = useState<string | null>(null);
  const [showGoalAnimation, setShowGoalAnimation] = useState(false);
  const [showExtras, setShowExtras] = useState(false);
  const [celebrate, setCelebrate] = useState<{ give?: string; get?: string } | null>(null);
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
          expires_at: new Date(Date.now() + deadlineHours * 3600 * 1000).toISOString(),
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
      const give = userListings.find(l => selectedListings.includes(l.id))?.images?.[0];
      setCelebrate({ give, get: targetListing?.images?.[0] });
      try { playRetroHappySound(); } catch { /* optional */ }
      handleClose();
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
    setShowExtras(false);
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

  const enough = percentageReached >= 100;
  const meterPct = targetPrice > 0 ? Math.min(((totalCoins + coinAmount) / targetPrice) * 100, 100) : 100;

  return (
    <>
    <Dialog open={open} onOpenChange={(v) => v ? setStep(1) : handleClose()}>
      <DialogContent className="w-[96vw] max-w-lg h-[90vh] max-h-[90vh] p-0 gap-0 overflow-hidden rounded-[2rem] flex flex-col">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3 space-y-3">
          <DialogTitle className="text-2xl font-extrabold text-center">Bytt til deg «{listingTitle}» ⇄</DialogTitle>
          <p className="text-center text-sm text-muted-foreground">Trykk på en leke du vil gi. Så trykker du «Send bytte!».</p>
        </DialogHeader>

        {/* Trade hero */}
        {userListings.length > 0 && (
          <div className="mx-4 rounded-3xl bg-gradient-to-br from-primary/10 via-accent/10 to-success/10 p-3 relative overflow-hidden">
            {showGoalAnimation && <div className="absolute inset-0 z-10 flex items-center justify-center bg-success/20 animate-fade-in"><Sparkles className="h-10 w-10 text-success animate-bounce" /></div>}
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground mb-1">Du gir</p>
                <div className="flex -space-x-3 h-14 items-center">
                  {selectedListingsData.length === 0
                    ? <div className="h-14 w-14 rounded-lg border-2 border-dashed border-primary/40 flex items-center justify-center text-primary"><Plus className="h-5 w-5" /></div>
                    : selectedListingsData.slice(0, 3).map(l => <img key={l.id} src={l.images?.[0] || '/placeholder.svg'} alt={l.title} className="h-14 w-14 rounded-lg object-cover ring-2 ring-background shadow-md animate-scale-in" />)}
                  {selectedListingsData.length > 3 && <span className="h-14 w-14 rounded-lg bg-background ring-2 ring-background flex items-center justify-center text-sm font-bold">+{selectedListingsData.length - 3}</span>}
                </div>
              </div>
              <div className={cn("h-11 w-11 shrink-0 rounded-full flex items-center justify-center shadow-lg transition-colors", enough ? "bg-success text-success-foreground" : "bg-background text-primary")}>
                <ArrowRightLeft className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0 text-right">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground mb-1">Du får</p>
                <img src={targetListing?.images?.[0] || '/placeholder.svg'} alt={listingTitle} onClick={() => setViewingListingId(targetListingId)} className="ml-auto h-14 w-14 rounded-lg object-cover ring-2 ring-background shadow-md cursor-pointer" />
              </div>
            </div>
            {targetPrice > 0 && (
              <div className="mt-3">
                <div className="h-3 rounded-full bg-background/70 overflow-hidden">
                  <div className={cn("h-full rounded-full transition-all duration-500", meterPct >= 100 ? "bg-success" : "bg-gradient-to-r from-primary to-accent")} style={{ width: `${meterPct}%` }} />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-center text-foreground">
                  {meterPct >= 100 ? "🎉 Et rettferdig bytte!" : `${totalCoins + coinAmount} av ${targetPrice} 💰 – legg til flere leker eller mynter`}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {(userListings.length === 0 ? (
            <div className="flex flex-col items-center text-center gap-3 py-2">
              <div className="relative w-full max-w-xs">
                <img src={emptySwapIllustration} alt="Ta bilde av leken din med mobilen" width={1024} height={768} className="w-full rounded-3xl shadow-lg animate-fade-in" />
                <span className="absolute -top-2 -right-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground shadow-md animate-bounce">Tar 1 min!</span>
              </div>
              <h3 className="text-lg font-bold">Du har ingen leker å bytte med ennå</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Ta et bilde av en leke du ikke bruker lenger, så skriver AI annonsen for deg. Eller fyll på med mynter og kjøp leken med en gang.</p>
              <div className="grid w-full gap-2 mt-1">
                <Button onClick={() => { onOpenChange(false); navigate('/add'); }} className="h-14 gap-2 rounded-2xl text-base"><Camera className="h-5 w-5" /> Ta bilde og legg ut en leke</Button>
                <Button variant="outline" onClick={() => { onOpenChange(false); navigate('/buy-coins'); }} className="h-14 gap-2 rounded-2xl text-base"><Coins className="h-5 w-5" /> Fyll på mynter og kjøp leken</Button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-base font-extrabold mb-2">Hva vil du gi? 👇</p>
              <div className="grid grid-cols-2 gap-3">
                {userListings.map((listing, i) => {
                  const isSelected = selectedListings.includes(listing.id);
                  return (
                    <button type="button" key={listing.id} onClick={() => toggleListing(listing.id)} style={{ animationDelay: `${i * 40}ms` }}
                      className={cn("group relative aspect-square overflow-hidden rounded-xl text-left animate-fade-in transition-all active:scale-95",
                        isSelected ? "ring-[3px] ring-primary shadow-xl" : "ring-1 ring-border")}>
                      <img src={listing.images?.[0] || '/placeholder.svg'} alt={listing.title} className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-500", isSelected && "scale-110")} />
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-foreground/80 to-transparent" />
                      <span className="absolute top-2 left-2 rounded-md bg-background/90 px-2 py-0.5 text-xs font-bold shadow">{listing.price || 0} 💰</span>
                      <span className={cn("absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full shadow-lg transition-all",
                        isSelected ? "bg-primary text-primary-foreground scale-100" : "bg-background/80 text-transparent scale-90")}><Check className="h-5 w-5" strokeWidth={3} /></span>
                      <span role="button" onClick={(e) => { e.stopPropagation(); setViewingListingId(listing.id); }} className="absolute bottom-2 left-3 right-10 text-sm font-bold text-background line-clamp-2 underline decoration-background/50 underline-offset-2">{listing.title}</span>
                      <span role="button" aria-label="Se detaljer" onClick={(e) => { e.stopPropagation(); setViewingListingId(listing.id); }}
                        className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 shadow"><Info className="h-4 w-4 text-foreground" /></span>
                    </button>
                  );
                })}
              </div>
            </>
          ))}

          {userListings.length > 0 && !showExtras && (
            <button type="button" onClick={() => setShowExtras(true)} className="mt-4 w-full min-h-12 rounded-2xl border-2 border-dashed border-border text-sm font-bold text-muted-foreground active:scale-[0.98]">
              ＋ Legg til mynter eller en hilsen (valgfritt)
            </button>
          )}
          {userListings.length > 0 && showExtras && (
            <div className="space-y-5 mt-4">
              <div>
                <p className="text-sm font-semibold mb-2">Vil du legge til mynter? <span className="text-muted-foreground font-normal">(valgfritt)</span></p>
                <div className="flex items-center gap-3 rounded-3xl bg-muted/60 p-3">
                  <button type="button" onClick={() => setCoinAmount(Math.max(0, coinAmount - 10))} disabled={coinAmount === 0} className="h-14 w-14 rounded-lg bg-background shadow flex items-center justify-center active:scale-90 disabled:opacity-40"><Minus className="h-6 w-6" /></button>
                  <div className="flex-1 text-center">
                    <div key={coinAmount} className="text-3xl font-bold animate-scale-in">{coinAmount} 💰</div>
                    <div className="text-xs text-muted-foreground">Du har {profile?.coins || 0} 💰</div>
                  </div>
                  <button type="button" onClick={() => setCoinAmount(Math.min(profile?.coins || 0, coinAmount + 10))} disabled={coinAmount >= (profile?.coins || 0)} className="h-14 w-14 rounded-lg bg-primary text-primary-foreground shadow flex items-center justify-center active:scale-90 disabled:opacity-40"><Plus className="h-6 w-6" /></button>
                </div>
                {priceDifference > 0 && (profile?.coins || 0) >= priceDifference && coinAmount !== priceDifference && (
                  <button type="button" onClick={() => setCoinAmount(priceDifference)} className="mt-2 w-full rounded-2xl border-2 border-dashed border-success/50 py-2.5 text-sm font-bold text-success active:scale-95">✨ Legg til {priceDifference} 💰 så det blir rettferdig</button>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold mb-2">Hilsen til eieren <span className="text-muted-foreground font-normal">(valgfritt)</span></p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {["Hei! Vil du bytte? 😊", "Kan vi møtes i helgen?", "Lekene mine er i fin stand 👍"].map(q => (
                    <button key={q} type="button" onClick={() => setMessage(message ? `${message} ${q}` : q)} className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary active:scale-95">{q}</button>
                  ))}
                </div>
                <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Skriv en melding…" className="rounded-2xl text-base min-h-[90px]" />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {userListings.length > 0 && (
          <div className="border-t border-border bg-background/95 backdrop-blur px-4 py-3 flex flex-col gap-2">
            {/* Deadline: how long the owner has to answer */}
            <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none]" role="radiogroup" aria-label="Frist for svar">
              <span className="shrink-0 text-sm font-bold">⏰ Svar innen</span>
              {[
                { h: 1, label: "1 t" },
                { h: 2, label: "2 t" },
                { h: 6, label: "6 t" },
                { h: 24, label: "1 dag" },
                { h: 72, label: "3 dager" },
              ].map((o) => (
                <button
                  key={o.h}
                  type="button"
                  role="radio"
                  aria-checked={deadlineHours === o.h}
                  onClick={() => setDeadlineHours(o.h)}
                  className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors active:scale-95 ${deadlineHours === o.h ? "bg-foreground text-background" : "bg-muted text-foreground"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <Button onClick={handleSubmit} disabled={selectedListings.length === 0 || createOfferMutation.isPending} className="flex-1 h-14 rounded-full text-lg font-extrabold shadow-lg">
              {createOfferMutation.isPending ? "Sender…" : selectedListings.length === 0 ? "Trykk på en leke først 👆" : <>Send bytte! 🚀</>}
            </Button>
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
    <SwapCelebration
      open={!!celebrate}
      giveImage={celebrate?.give}
      getImage={celebrate?.get}
      onPrimary={() => { setCelebrate(null); navigate('/offers'); }}
      onSecondary={() => { setCelebrate(null); navigate('/'); }}
    />
    </>
  );
};

export default SwapOfferWizard;
