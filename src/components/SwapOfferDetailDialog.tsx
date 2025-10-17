import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Coins, Gift, X, Check, ArrowLeft, ArrowRight, MapPin, User } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import CelebrationEffect from "./CelebrationEffect";
import { useUserLocation } from "@/hooks/useUserLocation";
import ToyCard from "./ToyCard";
import PublicProfileDialog from "./PublicProfileDialog";
import ListingDetailModal from "./ListingDetailModal";
import CounterOfferModal from "./CounterOfferModal";

interface OfferDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  offer: any;
  type: "received" | "sent";
}

const SwapOfferDetailDialog = ({ open, onOpenChange, offer, type }: OfferDetailDialogProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [showCounterOffer, setShowCounterOffer] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { location: userLocation } = useUserLocation();

  // Reset to first step whenever dialog opens
  useEffect(() => {
    if (open) {
      setCurrentStep(0);
    }
  }, [open, offer?.id]);

  const isIncoming = type === "received";
  const steps = isIncoming ? ["Oversikt", "Detaljer", "Avgjørelse"] : ["Detaljer"];

  // Fetch offer items (what they're offering)
  const { data: offerItems = [] } = useQuery({
    queryKey: ['offer-items', offer?.id],
    queryFn: async () => {
      if (!offer?.id) return [];
      const { data, error } = await supabase
        .from('offer_items')
        .select('*, listings(*)')
        .eq('offer_id', offer.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!offer?.id && open,
  });

  // Fetch offer history
  const { data: offerHistory = [] } = useQuery({
    queryKey: ['offer-history', offer?.id],
    queryFn: async () => {
      if (!offer?.id) return [];
      // Get all offers related to this offer (counter-offers)
      const { data, error } = await supabase
        .from('offers')
        .select('*, from_user:profiles!offers_from_user_id_fkey(full_name, avatar_url)')
        .or(`id.eq.${offer.id},counter_offer_id.eq.${offer.id}`)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!offer?.id && open,
  });

  const acceptMutation = useMutation({
    mutationFn: async () => {
      if (!offer) return;
      const { error } = await supabase
        .from("offers")
        .update({ status: "accepted" })
        .eq("id", offer.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setShowCelebration(true);
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["offers"] });
        toast({ title: "Tilbud godtatt! 🎉", description: "Du vil nå bli videreført til å avtale møte." });
        onOpenChange(false);
        if (offer) navigate(`/arrange-meeting/${offer.id}`);
      }, 2000);
    },
    onError: () => {
      toast({ title: "Feil", description: "Kunne ikke godta tilbud", variant: "destructive" });
    },
  });

  const declineMutation = useMutation({
    mutationFn: async () => {
      if (!offer) return;
      const { error } = await supabase
        .from("offers")
        .update({ status: "rejected" })
        .eq("id", offer.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers"] });
      toast({ title: "Tilbud avslått" });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Feil", description: "Kunne ikke avslå tilbud", variant: "destructive" });
    },
  });

  if (!offer) {
    return null;
  }

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c);
  };

  const distance = userLocation && offer.from_user?.location
    ? calculateDistance(
        userLocation.lat,
        userLocation.lng,
        // Parse location string if needed - adjust based on your location format
        0, // placeholder for from_user latitude
        0  // placeholder for from_user longitude
      )
    : null;

  const getOfferTypeIcon = (offerType: string) => {
    if (offerType === "swap") return <Gift className="w-5 h-5" />;
    return <Coins className="w-5 h-5" />;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Venter", variant: "outline" as const },
      accepted: { label: "Godtatt", variant: "default" as const },
      rejected: { label: "Avslått", variant: "destructive" as const },
      cancelled: { label: "Avbrutt", variant: "secondary" as const },
      archived: { label: "Arkivert", variant: "secondary" as const },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const renderStepContent = () => {
    if (!isIncoming) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-lg p-2">
              <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                {getOfferTypeIcon(offer.offer_type)}
                Du får
              </h3>
              {offer.listings && (
                <div 
                  className="cursor-pointer hover:scale-[1.02] transition-transform"
                  onClick={() => setSelectedListingId(offer.listings.id)}
                >
                  <div className="relative w-24 h-24 mx-auto">
                    <img 
                      src={offer.listings.images?.[0] || offer.listings.image || '/placeholder.svg'} 
                      alt={offer.listings.title}
                      className="w-full h-full object-cover rounded-md"
                    />
                  </div>
                  <p className="text-[11px] font-medium mt-1 text-center">{offer.listings.title}</p>
                  <p className="text-[10px] text-muted-foreground text-center">Bytte</p>
                </div>
              )}
            </div>
            <div className="bg-muted/50 rounded-lg p-2">
              <h3 className="font-semibold text-sm mb-2">Du tilbyr</h3>
              {offer.offer_type === "swap" && offerItems.length > 0 ? (
                <div className="space-y-2">
                  {offerItems.map((item: any) => (
                    <div 
                      key={item.id}
                      className="cursor-pointer hover:scale-[1.02] transition-transform"
                      onClick={() => setSelectedListingId(item.listings.id)}
                    >
                      <div className="relative w-24 h-24 mx-auto">
                        <img 
                          src={item.listings.images?.[0] || item.listings.image || '/placeholder.svg'} 
                          alt={item.listings.title}
                          className="w-full h-full object-cover rounded-md"
                        />
                      </div>
                      <p className="text-[11px] font-medium mt-1 text-center">{item.listings.title}</p>
                      <p className="text-[10px] text-muted-foreground text-center">Bytte</p>
                    </div>
                  ))}
                </div>
              ) : offer.coin_amount ? (
                <div className="flex flex-col items-center justify-center gap-2 py-4">
                  <Coins className="w-6 h-6 text-primary" />
                  <span className="text-lg font-bold text-center">{offer.coin_amount} Coins</span>
                </div>
              ) : null}
            </div>
          </div>
          {offer.message && (
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-semibold text-sm mb-2">Din melding</h4>
              <p className="text-sm">{offer.message}</p>
            </div>
          )}
        </div>
      );
    }

    switch (currentStep) {
      case 0:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg p-6">
              <div className="flex items-center gap-4 mb-4">
                <Avatar 
                  className="w-16 h-16 border-2 border-primary cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setShowProfile(true)}
                >
                  <AvatarImage src={offer.from_user?.avatar_url} />
                  <AvatarFallback>{offer.from_user?.full_name?.[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p 
                    className="font-semibold text-lg cursor-pointer hover:underline flex items-center gap-2"
                    onClick={() => setShowProfile(true)}
                  >
                    {offer.from_user?.full_name}
                    <User className="w-4 h-4" />
                  </p>
                  <p className="text-sm text-muted-foreground">sendte deg et tilbud</p>
                  {offer.from_user?.location && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                      <MapPin className="w-4 h-4" />
                      <span>{offer.from_user.location}</span>
                    </div>
                  )}
                </div>
              </div>
              {offer.message && (
                <div className="p-4 bg-background rounded-lg border">
                  <p className="text-sm">{offer.message}</p>
                </div>
              )}
            </div>
            <div className="text-center">
              <p className="text-muted-foreground mb-4">Gå videre for å se detaljene</p>
              <Button onClick={() => setCurrentStep(1)} size="lg" className="w-full">
                Neste <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        );

      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/50 rounded-lg p-2">
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  {getOfferTypeIcon(offer.offer_type)}
                  Du får
                </h3>
                {offer.offer_type === "swap" && offerItems.length > 0 ? (
                  <div className="space-y-2">
                    {offerItems.map((item: any) => (
                      <div 
                        key={item.id}
                        className="cursor-pointer hover:scale-[1.02] transition-transform"
                        onClick={() => setSelectedListingId(item.listings.id)}
                      >
                        <div className="relative w-24 h-24 mx-auto">
                          <img 
                            src={item.listings.images?.[0] || item.listings.image || '/placeholder.svg'} 
                            alt={item.listings.title}
                            className="w-full h-full object-cover rounded-md"
                          />
                        </div>
                        <p className="text-[11px] font-medium mt-1 text-center">{item.listings.title}</p>
                        <p className="text-[10px] text-muted-foreground text-center">Bytte</p>
                      </div>
                    ))}
                  </div>
                ) : offer.coin_amount ? (
                  <div className="flex items-center gap-2 justify-center">
                    <Coins className="w-6 h-6 text-primary" />
                    <span className="text-2xl font-bold">{offer.coin_amount} Coins</span>
                  </div>
                ) : null}
              </div>
              <div className="bg-muted/50 rounded-lg p-2">
                <h3 className="font-semibold text-sm mb-2">Du gir</h3>
                {offer.listings && (
                  <div 
                    className="cursor-pointer hover:scale-[1.02] transition-transform"
                    onClick={() => setSelectedListingId(offer.listings.id)}
                  >
                    <div className="relative w-24 h-24 mx-auto">
                      <img 
                        src={offer.listings.images?.[0] || offer.listings.image || '/placeholder.svg'} 
                        alt={offer.listings.title}
                        className="w-full h-full object-cover rounded-md"
                      />
                    </div>
                    <p className="text-[11px] font-medium mt-1 text-center">{offer.listings.title}</p>
                    <p className="text-[10px] text-muted-foreground text-center">Bytte</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setCurrentStep(0)} className="flex-1">
                <ArrowLeft className="mr-2 w-4 h-4" /> Tilbake
              </Button>
              <Button onClick={() => setCurrentStep(2)} className="flex-1">
                Neste <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center p-4 bg-gradient-to-b from-primary/10 to-transparent rounded-lg">
              <h3 className="text-xl font-bold mb-1">Hva vil du gjøre?</h3>
              <p className="text-sm text-muted-foreground">Velg om du vil godta, avslå eller komme med motforslag</p>
            </div>
            
            {/* Show history if there are counter-offers */}
            {offerHistory.length > 1 && (
              <div className="bg-muted/30 rounded-lg p-4">
                <h4 className="font-semibold mb-3 text-sm">Historikk</h4>
                <div className="space-y-2">
                  {offerHistory.map((historyItem: any, index: number) => (
                    <div key={historyItem.id} className="flex items-start gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                      <div>
                        <p className="font-medium">{historyItem.from_user?.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(historyItem.created_at).toLocaleDateString('nb-NO', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3">
              <Button
                size="default"
                onClick={() => acceptMutation.mutate()}
                disabled={acceptMutation.isPending}
                className="h-12"
              >
                <Check className="mr-2 w-5 h-5" />
                Godta tilbud
              </Button>
              <Button
                size="default"
                variant="secondary"
                onClick={() => setShowCounterOffer(true)}
                className="h-12"
              >
                <ArrowRight className="mr-2 w-5 h-5" />
                Komme med motforslag
              </Button>
              <Button
                size="default"
                variant="outline"
                onClick={() => declineMutation.mutate()}
                disabled={declineMutation.isPending}
                className="h-12"
              >
                <X className="mr-2 w-5 h-5" />
                Avslå tilbud
              </Button>
            </div>
            <Button variant="ghost" onClick={() => setCurrentStep(1)} className="w-full">
              <ArrowLeft className="mr-2 w-4 h-4" /> Tilbake
            </Button>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl h-[90vh] overflow-hidden bg-background fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] sm:w-full flex flex-col">
          <div className="sr-only">Detaljer om bytteforslag</div>
          {/* Close button at top right */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute -top-3 -right-3 z-50 bg-white rounded-full p-2 shadow-lg hover:shadow-xl transition-shadow border border-gray-200"
          >
            <X className="h-5 w-5 text-gray-600" />
          </button>

          <DialogHeader className="pt-6">
            <DialogTitle className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                {getOfferTypeIcon(offer.offer_type)}
                <span>Bytteforslag</span>
              </div>
              <div className="flex gap-2">
                {getStatusBadge(offer.status)}
                {!offer.viewed && type === "received" && (
                  <Badge className="bg-gradient-to-r from-pink-500 to-purple-500 text-white animate-pulse">
                    NY
                  </Badge>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>

          {isIncoming && (
            <div className="flex gap-2 mb-4">
              {steps.map((step, index) => (
                <div
                  key={step}
                  className={`flex-1 h-2 rounded-full transition-colors ${
                    index <= currentStep ? "bg-primary" : "bg-muted"
                  }`}
                />
              ))}
            </div>
          )}

          <AnimatePresence mode="wait">{renderStepContent()}</AnimatePresence>
        </DialogContent>
      </Dialog>
      
      {showCelebration && <CelebrationEffect onComplete={() => setShowCelebration(false)} />}
      
      {showProfile && offer.from_user && (
        <PublicProfileDialog
          open={showProfile}
          onOpenChange={setShowProfile}
          userId={offer.from_user_id}
        />
      )}

      {selectedListingId && (
        <ListingDetailModal
          open={!!selectedListingId}
          onOpenChange={(open) => !open && setSelectedListingId(null)}
          listingId={selectedListingId}
        />
      )}

      {showCounterOffer && (
        <CounterOfferModal
          open={showCounterOffer}
          onOpenChange={setShowCounterOffer}
          originalOffer={offer}
          offererId={offer.from_user_id}
        />
      )}
    </>
  );
};

export default SwapOfferDetailDialog;
