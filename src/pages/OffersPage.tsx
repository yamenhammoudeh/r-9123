import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
      navigate(`/arrange-meeting?offerId=${offerId}`);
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

  const OfferCard = ({ offer, isSent }: { offer: OfferWithDetails; isSent: boolean }) => {
    const profile = isSent ? offer.to_user : offer.from_user;
    const isExpired = new Date(offer.expires_at) < new Date();
    const isPending = offer.status === 'pending';
    const isNew = !isSent && !offer.viewed;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        onClick={() => handleOfferClick(offer, isSent ? "sent" : "received")}
        className="cursor-pointer"
      >
        <Card className="overflow-hidden hover:shadow-lg transition-all relative">
          {isNew && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-2 -right-2 z-10"
            >
              <Badge className="bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold animate-pulse shadow-lg">
                NY
              </Badge>
            </motion.div>
          )}
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Avatar className="h-12 w-12 border-2 border-primary/20">
                <AvatarImage src={profile?.avatar_url} />
                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                  {profile?.full_name?.[0]}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm truncate">{profile?.full_name}</p>
                  {getStatusBadge(offer.status)}
                  {isExpired && isPending && (
                    <Badge variant="destructive" className="text-xs">Utløpt</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                  {getOfferTypeIcon(offer.offer_type)}
                  <span className="capitalize">{offer.offer_type === 'swap' ? 'Bytte' : offer.offer_type === 'coins' ? 'Coins' : 'Gratis'}</span>
                  <span>•</span>
                  <Clock className="h-3 w-3" />
                  <span>{new Date(offer.created_at).toLocaleDateString('nb-NO')}</span>
                </div>

                {profile?.location && (
                  <p className="text-xs text-muted-foreground mb-2">
                    📍 {profile.location}
                    {userLocation && offer.listings?.latitude && offer.listings?.longitude && (
                      <> · {Math.round(calculateDistance(
                        userLocation.lat,
                        userLocation.lng,
                        parseFloat(offer.listings.latitude),
                        parseFloat(offer.listings.longitude)
                      ))} km unna</>
                    )}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <img 
                    src={offer.listings?.images?.[0] || '/placeholder.svg'} 
                    alt={offer.listings?.title}
                    className="w-12 h-12 object-cover rounded-md"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{offer.listings?.title}</p>
                    {offer.offer_items && offer.offer_items.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {offer.offer_items.length} leke{offer.offer_items.length > 1 ? 'r' : ''}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {isSent && isPending && (
                      <>
                        <DropdownMenuItem onClick={() => cancelMutation.mutate(offer.id)}>
                          <X className="h-4 w-4 mr-2" />
                          Avbryt tilbud
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem onClick={() => archiveMutation.mutate(offer.id)}>
                      <Archive className="h-4 w-4 mr-2" />
                      Arkiver
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => setDeleteOfferId(offer.id)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Slett
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  const EmptyState = ({ type }: { type: 'received' | 'sent' }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center py-12"
    >
      <div className="w-20 h-20 mx-auto mb-4 bg-primary/10 rounded-full flex items-center justify-center">
        <Package className="h-10 w-10 text-primary" />
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {type === 'received' ? 'Ingen innkommende forslag' : 'Ingen utgående forslag'}
      </h3>
      <p className="text-sm text-muted-foreground">
        {type === 'received' 
          ? 'Du har ikke mottatt noen forslag ennå'
          : 'Du har ikke sendt noen forslag ennå'}
      </p>
    </motion.div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">Logg inn først! 🎮</h2>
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
      <header className="sticky top-0 z-10 bg-primary text-primary-foreground rounded-b-[32px] pt-[env(safe-area-inset-top)] shadow-[0_8px_24px_hsl(var(--primary)/0.18)]">
        <div className="container px-4 pt-3 pb-4 space-y-3">
          <div className="flex items-center justify-between min-h-11 gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <Button variant="ghost" size="icon" aria-label="Tilbake" className="h-11 w-11 -ml-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => navigate(-1)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-[28px] leading-none font-extrabold tracking-tight">Bytter</h1>
            </div>
            <span className="text-[13px] text-[hsl(var(--teal-soft))]">{activeReceived.length + activeSent.length} aktive</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <TabsList className="h-auto bg-transparent p-0 gap-2 justify-start">
              <TabsTrigger value="received" className="min-h-9 rounded-full px-3.5 gap-1.5 text-sm font-semibold border border-primary-foreground/35 text-primary-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:border-transparent data-[state=active]:font-bold">
                Venter på deg
                {activeReceived.length > 0 && (
                  <span className="rounded-full bg-secondary text-secondary-foreground text-xs font-bold px-1.5 min-w-5 tabular-nums">
                    {activeReceived.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="sent" className="min-h-9 rounded-full px-3.5 gap-1.5 text-sm font-semibold border border-primary-foreground/35 text-primary-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:border-transparent data-[state=active]:font-bold">
                Sendt
                {activeSent.length > 0 && (
                  <span className="text-xs tabular-nums opacity-80">{activeSent.length}</span>
                )}
              </TabsTrigger>
            </TabsList>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'date' | 'type')}>
              <SelectTrigger aria-label="Sorter" className="w-[110px] h-9 rounded-full border-primary-foreground/35 bg-transparent text-primary-foreground text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Dato</SelectItem>
                <SelectItem value="type">Type</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      <div className="container px-4 py-4">
          {getNewOffersCount(activeReceived) > 0 && (
            <p className="mb-3 text-sm font-semibold">{getNewOffersCount(activeReceived)} nye forslag venter på svar fra deg</p>
          )}
          <TabsContent value="received" className="mt-0">
            <AnimatePresence mode="wait">
              {sortedReceived.length === 0 ? (
                <EmptyState key="empty-received" type="received" />
              ) : (
                <div key="content-received" className="space-y-3">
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
                <div key="content-sent" className="space-y-3">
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
