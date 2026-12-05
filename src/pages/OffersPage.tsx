import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Mascot } from "@/components/fun/Mascot";
import { Icon3D } from "@/components/fun/Icon3D";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SwapOfferDetailDialog from "@/components/SwapOfferDetailDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Clock, Package, Coins, MoreVertical, Trash2, X, Archive, CheckCircle2, ArrowRightLeft, Sparkles } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useUserLocation } from "@/hooks/useUserLocation";

type OfferWithDetails = any;

const OffersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { location: userLocation } = useUserLocation();
  const [sortBy, setSortBy] = useState<'date' | 'type'>('date');
  const [deleteOfferId, setDeleteOfferId] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [offerDialogType, setOfferDialogType] = useState<"received" | "sent">("received");

  // Fetch received offers
  const { data: receivedOffers = [] } = useQuery({
    queryKey: ['offers-received', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_user:profiles!offers_from_user_id_fkey(id, full_name, avatar_url, location),
          listings!offers_listing_id_fkey(id, title, images, price)
        `)
        .eq('to_user_id', user!.id)
        .neq('status', 'deleted')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const offersWithItems = await Promise.all(
        (data || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user
  });

  // Fetch sent offers
  const { data: sentOffers = [] } = useQuery({
    queryKey: ['offers-sent', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          to_user:profiles!offers_to_user_id_fkey(id, full_name, avatar_url, location),
          listings!offers_listing_id_fkey(id, title, images, price)
        `)
        .eq('from_user_id', user!.id)
        .neq('status', 'deleted')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const offersWithItems = await Promise.all(
        (data || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user
  });

  // Mark offer as viewed mutation
  const markAsViewedMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from("offers")
        .update({ viewed: true })
        .eq("id", offerId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'deleted' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Slettet!",
        description: "Tilbudet er fjernet",
      });
      setDeleteOfferId(null);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'cancelled' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Avbrutt!",
        description: "Tilbudet er avbrutt",
      });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'archived' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Arkivert!",
        description: "Tilbudet er arkivert",
      });
    },
  });

  const acceptMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'accepted' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: (_, offerId) => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Godtatt!",
        description: "Tilbudet er godtatt",
      });
      navigate(`/arrange-meeting/${offerId}`);
    },
  });

  const declineMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'rejected' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Avslått",
        description: "Tilbudet er avslått",
      });
    },
  });

  const sortOffers = (offers: OfferWithDetails[]) => {
    if (sortBy === 'date') {
      return [...offers].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else {
      return [...offers].sort((a, b) => 
        a.offer_type.localeCompare(b.offer_type)
      );
    }
  };

  const handleOfferClick = (offer: any, type: "received" | "sent") => {
    setSelectedOffer(offer);
    setOfferDialogType(type);
    if (type === "received" && !offer.viewed) {
      markAsViewedMutation.mutate(offer.id);
    }
    // Scroll to top when opening offer
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getNewOffersCount = (offers: any[]) => {
    return offers?.filter(o => !o.viewed).length || 0;
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; variant: any; className: string }> = {
      pending: { label: 'Venter', variant: 'secondary', className: 'bg-yellow-100 text-yellow-800' },
      accepted: { label: 'Godtatt', variant: 'default', className: 'bg-green-100 text-green-800' },
      rejected: { label: 'Avslått', variant: 'destructive', className: 'bg-red-100 text-red-800' },
      cancelled: { label: 'Avbrutt', variant: 'secondary', className: 'bg-gray-100 text-gray-800' },
      archived: { label: 'Arkivert', variant: 'secondary', className: 'bg-blue-100 text-blue-800' },
    };

    const badge = badges[status] || badges.pending;
    return (
      <Badge variant={badge.variant} className={`text-xs ${badge.className}`}>
        {badge.label}
      </Badge>
    );
  };

  const getOfferTypeIcon = (type: string) => {
    switch (type) {
      case 'swap':
        return <ArrowRightLeft className="h-4 w-4" />;
      case 'coins':
        return <Coins className="h-4 w-4" />;
      case 'free':
        return <Sparkles className="h-4 w-4" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const STATUS: Record<string, { label: string; cls: string }> = {
    pending: { label: "Venter på svar", cls: "bg-[hsl(var(--sun-soft))] text-foreground" },
    accepted: { label: "Godtatt", cls: "bg-[hsl(152_60%_90%)] text-[hsl(152_55%_25%)]" },
    rejected: { label: "Avslått", cls: "bg-muted text-muted-foreground" },
    cancelled: { label: "Avbrutt", cls: "bg-muted text-muted-foreground" },
    archived: { label: "Arkivert", cls: "bg-muted text-muted-foreground" },
  };

  const timeAgo = (iso: string) => {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return "nå";
    if (m < 60) return `${m} min siden`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} t siden`;
    const d = Math.round(h / 24);
    return d === 1 ? "i går" : `${d} dager siden`;
  };

  /** One toy (or a small stack of toys) on a swap card. */
  const ToyTile = ({ label, images, title, extra }: { label: string; images: string[]; title: string; extra?: number }) => (
    <div className="min-w-0 flex-1">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="relative aspect-square overflow-hidden rounded-[20px] bg-muted">
        <img src={images[0] || "/placeholder.svg"} alt="" className="h-full w-full object-cover" />
        {extra && extra > 0 ? (
          <span className="absolute bottom-2 right-2 rounded-full bg-card/95 px-2 py-0.5 text-xs font-bold shadow">+{extra}</span>
        ) : null}
      </div>
      <p className="mt-1.5 line-clamp-1 text-sm font-bold">{title}</p>
    </div>
  );

  const OfferCard = ({ offer, isSent }: { offer: OfferWithDetails; isSent: boolean }) => {
    const profile = isSent ? offer.to_user : offer.from_user;
    const isExpired = offer.expires_at && new Date(offer.expires_at) < new Date();
    const isPending = offer.status === "pending" && !isExpired;
    const isNew = !isSent && !offer.viewed;
    const status = isExpired && offer.status === "pending" ? { label: "Utløpt", cls: "bg-muted text-muted-foreground" } : STATUS[offer.status] || STATUS.pending;

    // Their toys in the offer vs. the toy the offer is about.
    const offeredToys = (offer.offer_items || []).map((it: any) => it.listings).filter(Boolean);
    const offeredImages = offeredToys.map((l: any) => l.images?.[0]).filter(Boolean);
    const offeredTitle = offeredToys.length > 1 ? `${offeredToys[0].title} + ${offeredToys.length - 1}` : offeredToys[0]?.title || (offer.coin_amount ? `${offer.coin_amount} mynter` : "Tilbud");
    const target = { images: offer.listings?.images || [], title: offer.listings?.title || "Leke" };
    const give = isSent ? { images: offeredImages, title: offeredTitle, extra: offeredToys.length - 1 } : { ...target, extra: 0 };
    const get = isSent ? { ...target, extra: 0 } : { images: offeredImages, title: offeredTitle, extra: offeredToys.length - 1 };
    const first = profile?.full_name?.split(" ")[0] || "Noen";

    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        onClick={() => handleOfferClick(offer, isSent ? "sent" : "received")}
        className={`relative cursor-pointer rounded-[28px] bg-card p-4 shadow-[0_2px_10px_hsl(var(--foreground)/0.06)] ring-1 transition-shadow active:scale-[0.99] ${isNew ? "ring-2 ring-primary" : "ring-border/60"}`}
      >
        {/* Who + status */}
        <header className="mb-3 flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={profile?.avatar_url} />
            <AvatarFallback className="bg-[hsl(var(--sky-soft))] font-bold text-foreground">{first[0]}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-extrabold">
              {isSent ? `Til ${first}` : first}
              {isNew && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-primary-foreground">Ny</span>}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {timeAgo(offer.created_at)}{profile?.location ? ` · ${profile.location}` : ""}
            </p>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status.cls}`}>{status.label}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost" aria-label="Flere valg" className="-mr-2 h-10 w-10 rounded-full">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              {isSent && isPending && (
                <>
                  <DropdownMenuItem onClick={() => cancelMutation.mutate(offer.id)}>
                    <X className="mr-2 h-4 w-4" /> Trekk tilbake
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => archiveMutation.mutate(offer.id)}>
                <Archive className="mr-2 h-4 w-4" /> Arkiver
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDeleteOfferId(offer.id)} className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 h-4 w-4" /> Slett
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* The swap: you give ⇄ you get */}
        <div className="flex items-center gap-3">
          <ToyTile label="Du gir" images={give.images} title={give.title} extra={give.extra} />
          <div className="mt-3 grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[hsl(var(--sun-soft))] shadow-sm">
            <Icon3D name="swap" size={30} />
          </div>
          <ToyTile label="Du får" images={get.images} title={get.title} extra={get.extra} />
        </div>

        {offer.coin_amount > 0 && offeredToys.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--sun-soft))] px-3 py-1 text-xs font-bold">
            <Icon3D name="coin" size={16} /> {isSent ? "Du legger til" : "Pluss"} {offer.coin_amount} mynter
          </p>
        )}

        {offer.message && (
          <p className="mt-3 line-clamp-2 rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground">«{offer.message}»</p>
        )}

        {/* One clear next step */}
        {!isSent && isPending ? (
          <div className="mt-4 grid grid-cols-[1fr_1.5fr] gap-2" onClick={(e) => e.stopPropagation()}>
            <Button variant="outline" onClick={() => declineMutation.mutate(offer.id)} disabled={declineMutation.isPending} className="h-12 rounded-full border-2 font-bold">
              Nei takk
            </Button>
            <Button onClick={() => acceptMutation.mutate(offer.id)} disabled={acceptMutation.isPending} className="h-12 rounded-full text-base font-extrabold">
              Godta byttet
            </Button>
          </div>
        ) : offer.status === "accepted" ? (
          <Button onClick={(e) => { e.stopPropagation(); navigate(`/arrange-meeting/${offer.id}`); }} className="mt-4 h-12 w-full rounded-full text-base font-extrabold">
            <Icon3D name="handshake" size={24} className="mr-2" /> Avtal møte
          </Button>
        ) : isSent && isPending ? (
          <p className="mt-3 text-center text-xs text-muted-foreground">Vi sier fra når {first} svarer.</p>
        ) : null}
      </motion.article>
    );
  };

  const EmptyState = ({ type }: { type: 'received' | 'sent' }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center py-12"
    >
      <div className="mx-auto mb-3 grid h-40 w-40 place-items-center rounded-full bg-[hsl(var(--sky-soft))]">
        <Mascot size={120} mood={type === 'received' ? "happy" : "wave"} />
      </div>
      <h3 className="text-xl font-extrabold mb-2">
        {type === 'received' ? 'Ingen har spurt ennå' : 'Du har ikke sendt noe ennå'}
      </h3>
      <p className="text-sm text-muted-foreground mb-5 max-w-xs mx-auto">
        {type === 'received'
          ? 'Legg ut flere leker, så får du flere bytteforslag!'
          : 'Finn en leke du liker og trykk «Bytt». Det tar bare et øyeblikk!'}
      </p>
      <Button onClick={() => navigate(type === 'received' ? '/add' : '/')} className="h-12 rounded-full px-6 font-extrabold">
        <Icon3D name={type === 'received' ? "camera" : "search"} size={24} className="mr-1.5" />
        {type === 'received' ? 'Legg ut en leke' : 'Finn leker'}
      </Button>
    </motion.div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-extrabold mb-2">Logg inn først</h2>
            <p className="text-muted-foreground mb-4">Du må være logget inn for å se forslag</p>
            <Button onClick={() => navigate('/auth')}>
              Logg inn
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeReceived = receivedOffers.filter(o => o.status !== 'archived');
  const activeSent = sentOffers.filter(o => o.status !== 'archived');
  const sortedReceived = sortOffers(activeReceived);
  const sortedSent = sortOffers(activeSent);

  return (
    <div className="min-h-screen bg-background pb-20">
      <Tabs defaultValue="received" className="w-full">
      <header className="app-header sticky top-0 z-10">
        <div className="container px-4 pt-3 pb-4 space-y-3">
          <div className="flex items-center justify-between min-h-11 gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <Button variant="ghost" size="icon" aria-label="Tilbake" className="app-header-btn h-11 w-11 -ml-2 rounded-full bg-transparent" onClick={() => navigate(-1)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-[28px] leading-none font-extrabold tracking-tight">Bytter</h1>
            </div>
            <span className="app-header-muted text-[13px]">{activeReceived.length + activeSent.length} aktive</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <TabsList className="h-auto bg-transparent p-0 gap-2 justify-start">
              <TabsTrigger value="received" className="app-header-chip min-h-10 rounded-full px-4 gap-1.5 text-sm font-semibold data-[state=active]:shadow-none">
                Venter på deg
                {activeReceived.length > 0 && (
                  <span className="rounded-full bg-secondary text-secondary-foreground text-xs font-bold px-1.5 min-w-5 tabular-nums">
                    {activeReceived.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="sent" className="app-header-chip min-h-10 rounded-full px-4 gap-1.5 text-sm font-semibold data-[state=active]:shadow-none">
                Sendt
                {activeSent.length > 0 && (
                  <span className="text-xs tabular-nums opacity-80">{activeSent.length}</span>
                )}
              </TabsTrigger>
            </TabsList>
          </div>
        </div>
      </header>

      <div className="container px-4 py-4">
          {getNewOffersCount(activeReceived) > 0 && (
            <p className="mb-3 flex items-center gap-2 text-sm font-bold"><Icon3D name="gift" size={22} /> {getNewOffersCount(activeReceived)} nye bytteforslag til deg</p>
          )}
          <TabsContent value="received" className="mt-0">
            <AnimatePresence mode="wait">
              {sortedReceived.length === 0 ? (
                <EmptyState key="empty-received" type="received" />
              ) : (
                <div key="content-received" className="space-y-4">
                  {sortedReceived.map((offer) => (
                    <OfferCard key={offer.id} offer={offer} isSent={false} />
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="sent" className="mt-0">
            <AnimatePresence mode="wait">
              {sortedSent.length === 0 ? (
                <EmptyState key="empty-sent" type="sent" />
              ) : (
                <div key="content-sent" className="space-y-4">
                  {sortedSent.map((offer) => (
                    <OfferCard key={offer.id} offer={offer} isSent={true} />
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>
      </div>
      </Tabs>

      <AlertDialog open={!!deleteOfferId} onOpenChange={() => setDeleteOfferId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette forslag?</AlertDialogTitle>
            <AlertDialogDescription>
              Dette vil permanent fjerne forslaget. Handlingen kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteOfferId && deleteMutation.mutate(deleteOfferId)}>
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SwapOfferDetailDialog
        open={!!selectedOffer}
        onOpenChange={(open) => !open && setSelectedOffer(null)}
        offer={selectedOffer}
        type={offerDialogType}
      />
    </div>
  );
};

export default OffersPage;
