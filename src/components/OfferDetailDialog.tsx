import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Coins, Gift, X, Check, ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import CelebrationEffect from "./CelebrationEffect";

interface OfferDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  offer: any;
  type: "received" | "sent";
}

const OfferDetailDialog = ({ open, onOpenChange, offer, type }: OfferDetailDialogProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isIncoming = type === "received";
  const steps = isIncoming ? ["Oversikt", "Detaljer", "Avgjørelse"] : ["Detaljer"];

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

  // Return early if no offer - AFTER all hooks
  if (!offer) {
    return null;
  }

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
          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="font-semibold mb-4 text-lg">Ditt tilbud</h3>
            {offer.offer_type === "swap" && offer.offer_items?.[0]?.listings ? (
              <div className="flex gap-4">
                <img
                  src={offer.offer_items[0].listings.images[0]}
                  alt={offer.offer_items[0].listings.title}
                  className="w-24 h-24 object-cover rounded-lg"
                />
                <div>
                  <p className="font-medium">{offer.offer_items[0].listings.title}</p>
                  <p className="text-sm text-muted-foreground">Bytte</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Coins className="w-6 h-6 text-primary" />
                <span className="text-2xl font-bold">{offer.coin_amount} mynter</span>
              </div>
            )}
            {offer.message && (
              <div className="mt-4 p-4 bg-background rounded-lg border">
                <p className="text-sm font-medium mb-1">Din melding:</p>
                <p className="text-sm text-muted-foreground">{offer.message}</p>
              </div>
            )}
          </div>
          <div className="bg-muted/50 rounded-lg p-6">
            <h3 className="font-semibold mb-4 text-lg">For leken</h3>
            {offer.listings && (
              <div className="flex gap-4">
                <img
                  src={offer.listings.images[0]}
                  alt={offer.listings.title}
                  className="w-24 h-24 object-cover rounded-lg"
                />
                <div>
                  <p className="font-medium">{offer.listings.title}</p>
                  <p className="text-sm text-muted-foreground">{offer.listings.description}</p>
                </div>
              </div>
            )}
          </div>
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
                <Avatar className="w-16 h-16 border-2 border-primary">
                  <AvatarImage src={offer.from_user?.avatar_url} />
                  <AvatarFallback>{offer.from_user?.full_name?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-lg">{offer.from_user?.full_name}</p>
                  <p className="text-sm text-muted-foreground">sendte deg et tilbud</p>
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
            <div className="grid gap-6 md:grid-cols-2">
              <div className="bg-muted/50 rounded-lg p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  {getOfferTypeIcon(offer.offer_type)}
                  Du får
                </h3>
                {offer.offer_type === "swap" && offer.offer_items?.[0]?.listings ? (
                  <div>
                    <img
                      src={offer.offer_items[0].listings.images[0]}
                      alt={offer.offer_items[0].listings.title}
                      className="w-full h-48 object-cover rounded-lg mb-3"
                    />
                    <p className="font-medium">{offer.offer_items[0].listings.title}</p>
                    <p className="text-sm text-muted-foreground">{offer.offer_items[0].listings.description}</p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Coins className="w-8 h-8 text-primary" />
                    <span className="text-3xl font-bold">{offer.coin_amount} mynter</span>
                  </div>
                )}
              </div>
              <div className="bg-muted/50 rounded-lg p-6">
                <h3 className="font-semibold mb-4">Du gir</h3>
                {offer.listings && (
                  <div>
                    <img
                      src={offer.listings.images[0]}
                      alt={offer.listings.title}
                      className="w-full h-48 object-cover rounded-lg mb-3"
                    />
                    <p className="font-medium">{offer.listings.title}</p>
                    <p className="text-sm text-muted-foreground">{offer.listings.description}</p>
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
            <div className="text-center p-8 bg-gradient-to-b from-primary/10 to-transparent rounded-lg">
              <h3 className="text-2xl font-bold mb-2">Hva vil du gjøre?</h3>
              <p className="text-muted-foreground">Velg om du vil godta eller avslå tilbudet</p>
            </div>
            <div className="grid gap-4">
              <Button
                size="lg"
                onClick={() => acceptMutation.mutate()}
                disabled={acceptMutation.isPending}
                className="h-16 text-lg"
              >
                <Check className="mr-2 w-6 h-6" />
                Godta tilbud
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => declineMutation.mutate()}
                disabled={declineMutation.isPending}
                className="h-16 text-lg"
              >
                <X className="mr-2 w-6 h-6" />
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                {getOfferTypeIcon(offer.offer_type)}
                <span>
                  {offer.offer_type === "swap" ? "Bytteforslag" : "Kjøpstilbud"}
                </span>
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
    </>
  );
};

export default OfferDetailDialog;
