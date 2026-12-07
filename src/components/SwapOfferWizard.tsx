import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, Plus, Minus, ArrowRightLeft, Check, Info, Sparkles, Camera, Coins, ArrowDown, Pointer } from "lucide-react";
import { motion, useAnimationControls } from "framer-motion";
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
  // Top-up ("mellomlegg") the child asks for when their toys are worth more. null = use the suggestion.
  const [askTopUp, setAskTopUp] = useState(true);
  const [topUp, setTopUp] = useState<number | null>(null);
  const gridShake = useAnimationControls();
  const nudge = () => gridShake.start({ x: [0, -10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.5 } });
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

      // Create the offer (with the requested top-up, if any)
      const base = {
        from_user_id: user.id,
        to_user_id: sellerId,
        listing_id: targetListingId,
        offer_type: 'swap',
        coin_amount: coinAmount > 0 ? coinAmount : null,
        message: message || null,
        expires_at: new Date(Date.now() + deadlineHours * 3600 * 1000).toISOString(),
      };
      let { data: offer, error: offerError } = await supabase
        .from('offers')
        .insert(requestedTopUp ? ({ ...base, requested_coin_amount: requestedTopUp } as any) : base)
        .select()
        .single();
      // Database without the requested_coin_amount column yet: keep the request in the message instead.
      if (offerError && requestedTopUp && /requested_coin_amount/.test(offerError.message || '')) {
        const note = `💰 Jeg ber om ${requestedTopUp} mynter i mellomlegg.`;
        ({ data: offer, error: offerError } = await supabase
          .from('offers')
          .insert({ ...base, message: message ? `${message}\n${note}` : note })
          .select()
          .single());
      }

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
      nudge();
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
  const valueDiff = totalCoins + coinAmount - targetPrice; // > 0: my toys are worth more
  const topUpAmount = topUp ?? Math.max(0, valueDiff);
  const requestedTopUp = askTopUp && valueDiff > 0 && topUpAmount > 0 ? topUpAmount : 0;

  return (
    <>
    <Dialog open={open} onOpenChange={(v) => v ? setStep(1) : handleClose()}>
      <DialogContent className="w-[96vw] max-w-lg h-[90vh] max-h-[90vh] p-0 gap-0 overflow-hidden rounded-[14px] flex flex-col">
        {/* Header */}
        <DialogHeader className="px-5 pb-3 pt-5">
          <DialogTitle className="text-center text-xl font-extrabold">Foreslå et bytte</DialogTitle>
        </DialogHeader>

        {/* Trade hero: two big pictures, labels on the pictures */}
        {userListings.length > 0 && (
          <div className="relative mx-4">
            {showGoalAnimation && <div className="absolute inset-0 z-20 grid place-items-center rounded-[10px] bg-success/20 animate-fade-in"><Sparkles className="h-10 w-10 text-success" /></div>}
            <div className="relative">
            <div className="grid grid-cols-2 gap-2">
              {/* You give */}
              <div className="relative aspect-square overflow-hidden rounded-[10px] bg-muted">
                {selectedListingsData.length === 0 ? (
                  <motion.div
                    className="grid h-full w-full place-items-center rounded-[10px] border-2 border-dashed border-primary/50 bg-primary/5"
                    animate={{ backgroundColor: ["hsl(var(--primary) / 0.05)", "hsl(var(--primary) / 0.14)", "hsl(var(--primary) / 0.05)"] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <div className="flex flex-col items-center gap-1 text-primary">
                      <Plus className="h-8 w-8" strokeWidth={2.5} />
                      <span className="text-sm font-bold">Velg en leke</span>
                      <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}>
                        <ArrowDown className="h-5 w-5" strokeWidth={2.75} />
                      </motion.span>
                    </div>
                  </motion.div>
                ) : (
                  <>
                    {/* 1 toy: full picture. 2: side by side. 3+: a 2×2 collage. */}
                    <div className={cn("grid h-full w-full gap-0.5 bg-white", selectedListingsData.length === 2 ? "grid-cols-2" : selectedListingsData.length > 2 ? "grid-cols-2 grid-rows-2" : "")}>
                      {selectedListingsData.slice(0, 4).map((l, idx) => (
                        <div key={l.id} className="relative min-h-0 overflow-hidden">
                          <img src={l.images?.[0] || '/placeholder.svg'} alt={l.title} className="h-full w-full object-cover animate-scale-in" />
                          {idx === 3 && selectedListingsData.length > 4 && (
                            <span className="absolute inset-0 grid place-items-center bg-black/55 text-lg font-extrabold text-white">+{selectedListingsData.length - 3}</span>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 to-transparent" />
                    <p className="absolute bottom-2 left-2.5 right-2.5 line-clamp-1 text-[13px] font-bold text-white">
                      {selectedListingsData.length === 1 ? selectedListingsData[0].title : `${selectedListingsData.length} leker`}
                    </p>
                  </>
                )}
                <span className="absolute left-2 top-2 rounded-[6px] bg-white/90 px-2 py-0.5 text-[12px] font-extrabold text-[#B4532A] shadow-sm backdrop-blur">Du gir</span>
              </div>
              {/* You get */}
              <button type="button" onClick={() => setViewingListingId(targetListingId)} className="relative aspect-square overflow-hidden rounded-[10px] bg-muted text-left">
                <img src={targetListing?.images?.[0] || '/placeholder.svg'} alt={listingTitle} className="h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 to-transparent" />
                <p className="absolute bottom-2 left-2.5 right-2.5 line-clamp-1 text-[13px] font-bold text-white">{listingTitle}</p>
                <span className="absolute right-2 top-2 rounded-[6px] bg-white/90 px-2 py-0.5 text-[12px] font-extrabold text-[#0A6FB0] shadow-sm backdrop-blur">Du får</span>
              </button>
            </div>
            {/* Swap badge between the pictures */}
            <div className={cn("absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full shadow-lg ring-4 ring-background transition-colors", enough || selectedListingsData.length ? "bg-primary text-primary-foreground" : "bg-background text-primary")}>
              <ArrowRightLeft className="h-5 w-5" strokeWidth={2.75} />
            </div>
            </div>
            {/* What each side is worth, and the difference */}
            {selectedListingsData.length > 0 && (targetPrice > 0 || totalCoins > 0) && (
              <div className="mt-2.5 rounded-[10px] bg-muted/70 px-3 py-2">
                <div className="flex items-center justify-between text-[13px] font-bold tabular-nums">
                  <span>Du gir <span className="text-[#B4532A]">{totalCoins + coinAmount} 💰</span></span>
                  <span>Du får <span className="text-[#0A6FB0]">{targetPrice} 💰</span></span>
                </div>
                <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-background">
                  <div className="h-full bg-[#F2A07B] transition-[width] duration-500" style={{ width: `${((totalCoins + coinAmount) / Math.max(1, totalCoins + coinAmount + targetPrice)) * 100}%` }} />
                  <div className="h-full flex-1 bg-[#7CC4EE]" />
                </div>
                <p className="mt-1 text-center text-xs font-semibold text-muted-foreground">
                  {valueDiff === 0 ? "Helt likt – et rettferdig bytte ✓" : valueDiff > 0 ? `Lekene dine er verdt ${valueDiff} 💰 mer` : `Leken du får er verdt ${-valueDiff} 💰 mer`}
                </p>

                {/* Mellomlegg: ask for the difference (suggested, editable) */}
                {valueDiff > 0 && (
                  <div className="mt-2 rounded-[8px] border border-border bg-card p-2.5">
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">Be om mellomlegg</span>
                      <input type="checkbox" checked={askTopUp} onChange={(e) => setAskTopUp(e.target.checked)} className="h-5 w-5 accent-[hsl(var(--primary))]" />
                    </label>
                    {askTopUp && (
                      <div className="mt-2 flex items-center gap-2">
                        <button type="button" onClick={() => setTopUp(Math.max(0, topUpAmount - 10))} className="grid h-10 w-10 place-items-center rounded-[8px] bg-muted active:scale-95" aria-label="Mindre mellomlegg"><Minus className="h-5 w-5" /></button>
                        <div className="relative flex-1">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={topUpAmount}
                            onChange={(e) => setTopUp(Math.max(0, Math.round(Number(e.target.value) || 0)))}
                            aria-label="Mellomlegg i mynter"
                            className="h-10 w-full rounded-[8px] border-2 border-border bg-background text-center text-lg font-extrabold tabular-nums"
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">💰</span>
                        </div>
                        <button type="button" onClick={() => setTopUp(topUpAmount + 10)} className="grid h-10 w-10 place-items-center rounded-[8px] bg-muted active:scale-95" aria-label="Mer mellomlegg"><Plus className="h-5 w-5" /></button>
                      </div>
                    )}
                    {askTopUp && topUp !== null && topUp !== valueDiff && (
                      <button type="button" onClick={() => setTopUp(null)} className="mt-1.5 w-full text-xs font-bold text-primary">Bruk forslaget: {valueDiff} 💰</button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {(userListings.length === 0 ? (
            <div className="flex flex-col items-center text-center gap-3 py-2">
              <div className="relative w-full max-w-xs">
                <img src={emptySwapIllustration} alt="Ta bilde av leken din med mobilen" width={1024} height={768} className="w-full rounded-[10px] shadow-lg animate-fade-in" />
                <span className="absolute -top-2 -right-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground shadow-md animate-bounce">Tar 1 min!</span>
              </div>
              <h3 className="text-lg font-bold">Du har ingen leker å bytte med ennå</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Ta et bilde av en leke du ikke bruker lenger, så skriver AI annonsen for deg. Eller fyll på med mynter og kjøp leken med en gang.</p>
              <div className="grid w-full gap-2 mt-1">
                <Button onClick={() => { onOpenChange(false); navigate('/add'); }} className="h-14 gap-2 rounded-[10px] text-base"><Camera className="h-5 w-5" /> Ta bilde og legg ut en leke</Button>
                <Button variant="outline" onClick={() => { onOpenChange(false); navigate('/buy-coins'); }} className="h-14 gap-2 rounded-[10px] text-base"><Coins className="h-5 w-5" /> Fyll på mynter og kjøp leken</Button>
              </div>
            </div>
          ) : (
            <>
              <p className={cn("mb-2 text-sm font-bold transition-colors", selectedListings.length ? "text-muted-foreground" : "text-primary")}>Trykk på lekene du vil gi</p>
              <motion.div animate={gridShake} className="grid grid-cols-2 gap-3">
                {userListings.map((listing, i) => {
                  const isSelected = selectedListings.includes(listing.id);
                  return (
                    <motion.button type="button" key={listing.id} onClick={() => toggleListing(listing.id)} style={{ animationDelay: `${i * 40}ms` }}
                      animate={selectedListings.length === 0 ? { rotate: [0, -2.5, 2.5, -1.5, 0], scale: [1, 1.03, 1.03, 1, 1] } : { rotate: 0, scale: 1 }}
                      transition={selectedListings.length === 0 ? { duration: 0.7, repeat: Infinity, repeatDelay: Math.max(0, Math.min(userListings.length, 4) - 1) * 1.2 + 0.5, delay: (i % 4) * 1.2 } : { duration: 0.2 }}
                      className={cn("group relative aspect-square overflow-hidden rounded-[10px] text-left animate-fade-in transition-[transform,box-shadow] active:scale-95",
                        isSelected ? "ring-[3px] ring-primary shadow-xl" : "ring-1 ring-border")}>
                      <img src={listing.images?.[0] || '/placeholder.svg'} alt={listing.title} className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-500", isSelected && "scale-110")} />
                      {selectedListings.length === 0 && (
                        <>
                          {/* Glow that travels from toy to toy until one is chosen */}
                          <motion.span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-10 rounded-[10px] ring-[4px] ring-inset ring-primary shadow-[inset_0_0_24px_hsl(var(--primary)/0.6)]"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 1.2, repeat: Infinity, repeatDelay: Math.max(0, Math.min(userListings.length, 4) - 1) * 1.2, delay: (i % 4) * 1.2 }}
                          />
                          {i === 0 && (
                            <motion.span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-1/2 top-1/2 z-20 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
                              initial={{ opacity: 0, x: 20, y: 30 }}
                              animate={{ opacity: [0, 1, 1, 1, 0], x: [20, 0, 0, 0, 0], y: [30, 0, 0, 0, 0], scale: [1, 1, 0.8, 1, 1] }}
                              transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.4, times: [0, 0.35, 0.5, 0.65, 1] }}
                            >
                              <Pointer className="h-14 w-14 fill-white text-foreground" strokeWidth={1.5} />
                            </motion.span>
                          )}
                        </>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 to-transparent" />
                      <span className="absolute left-2 top-2 rounded-[6px] bg-white/90 px-1.5 py-0.5 text-[11px] font-bold shadow-sm">{listing.price || 0} 💰</span>
                      <span className={cn("absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full shadow-lg transition-all",
                        isSelected ? "bg-primary text-primary-foreground scale-100" : "bg-background/80 text-transparent scale-90")}><Check className="h-5 w-5" strokeWidth={3} /></span>
                      <span role="button" onClick={(e) => { e.stopPropagation(); setViewingListingId(listing.id); }} className="absolute bottom-2 left-2.5 right-10 line-clamp-1 text-[13px] font-bold text-white">{listing.title}</span>
                      <span role="button" aria-label="Se detaljer" onClick={(e) => { e.stopPropagation(); setViewingListingId(listing.id); }}
                        className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow"><Info className="h-3.5 w-3.5 text-foreground" /></span>
                    </motion.button>
                  );
                })}
              </motion.div>
            </>
          ))}

          {userListings.length > 0 && !showExtras && (
            <button type="button" onClick={() => setShowExtras(true)} className="mt-4 w-full min-h-12 rounded-[10px] border-2 border-dashed border-border text-sm font-bold text-muted-foreground active:scale-[0.98]">
              ＋ Legg til mynter eller en hilsen (valgfritt)
            </button>
          )}
          {userListings.length > 0 && showExtras && (
            <div className="space-y-5 mt-4">
              <div>
                <p className="text-sm font-semibold mb-2">Vil du legge til mynter? <span className="text-muted-foreground font-normal">(valgfritt)</span></p>
                <div className="flex items-center gap-3 rounded-[10px] bg-muted/60 p-3">
                  <button type="button" onClick={() => setCoinAmount(Math.max(0, coinAmount - 10))} disabled={coinAmount === 0} className="h-14 w-14 rounded-lg bg-background shadow flex items-center justify-center active:scale-90 disabled:opacity-40"><Minus className="h-6 w-6" /></button>
                  <div className="flex-1 text-center">
                    <div key={coinAmount} className="text-3xl font-bold animate-scale-in">{coinAmount} 💰</div>
                    <div className="text-xs text-muted-foreground">Du har {profile?.coins || 0} 💰</div>
                  </div>
                  <button type="button" onClick={() => setCoinAmount(Math.min(profile?.coins || 0, coinAmount + 10))} disabled={coinAmount >= (profile?.coins || 0)} className="h-14 w-14 rounded-lg bg-primary text-primary-foreground shadow flex items-center justify-center active:scale-90 disabled:opacity-40"><Plus className="h-6 w-6" /></button>
                </div>
                {priceDifference > 0 && (profile?.coins || 0) >= priceDifference && coinAmount !== priceDifference && (
                  <button type="button" onClick={() => setCoinAmount(priceDifference)} className="mt-2 w-full rounded-[10px] border-2 border-dashed border-success/50 py-2.5 text-sm font-bold text-success active:scale-95">✨ Legg til {priceDifference} 💰 så det blir rettferdig</button>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold mb-2">Hilsen til eieren <span className="text-muted-foreground font-normal">(valgfritt)</span></p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {["Hei! Vil du bytte? 😊", "Kan vi møtes i helgen?", "Lekene mine er i fin stand 👍"].map(q => (
                    <button key={q} type="button" onClick={() => setMessage(message ? `${message} ${q}` : q)} className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary active:scale-95">{q}</button>
                  ))}
                </div>
                <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Skriv en melding…" className="rounded-[10px] text-base min-h-[90px]" />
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
                  className={`h-9 shrink-0 rounded-[8px] px-3.5 text-sm font-bold transition-colors active:scale-95 ${deadlineHours === o.h ? "bg-foreground text-background" : "bg-muted text-foreground"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <Button onClick={handleSubmit} disabled={createOfferMutation.isPending} className={cn("flex-1 h-14 rounded-[10px] text-lg font-extrabold shadow-lg", selectedListings.length === 0 && "opacity-60 shadow-none")}>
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
