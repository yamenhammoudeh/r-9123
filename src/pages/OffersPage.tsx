import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, Info, ArrowRightLeft, Package, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import CounterOfferModal from "@/components/CounterOfferModal";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

const OffersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Fetch current user's profile
  const { data: currentUserProfile } = useQuery({
    queryKey: ['current-user-profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user?.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch received offers with offer items
  const { data: receivedOffers = [], isLoading: receivedLoading, refetch } = useQuery({
    queryKey: ['offers-received', user?.id],
    queryFn: async () => {
      const { data: offers, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_profile:profiles!offers_from_user_id_fkey(id, full_name, avatar_url),
          listing:listings!offers_listing_id_fkey(id, title, images)
        `)
        .eq('to_user_id', user?.id)
        .eq('status', 'pending')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Fetch offer items for each offer
      const offersWithItems = await Promise.all(
        (offers || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listing:listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user,
  });

  // Subscribe to real-time updates
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`offers-page:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'offers',
          filter: `to_user_id=eq.${user.id}`
        },
        () => {
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, refetch]);

  const OfferCard = ({ offer, currentUserProfile }: { offer: any; currentUserProfile: any }) => {
    const [timeLeft, setTimeLeft] = useState("");
    const [aiAssessment, setAiAssessment] = useState<string | null>(null);
    const [isLoadingAI, setIsLoadingAI] = useState(false);
    const [viewingListing, setViewingListing] = useState<any>(null);
    const [showCounterOfferModal, setShowCounterOfferModal] = useState(false);
    const [showDeclineDialog, setShowDeclineDialog] = useState(false);
    const [declineReason, setDeclineReason] = useState("");
    const [declineNote, setDeclineNote] = useState("");
    const [isExpanded, setIsExpanded] = useState(false);
    const queryClient = useQueryClient();

    // Track viewed offers
    const [isViewed, setIsViewed] = useState(() => {
      const viewedOffers = localStorage.getItem('viewedOffers');
      if (viewedOffers) {
        const viewed = JSON.parse(viewedOffers);
        return viewed.includes(offer.id);
      }
      return false;
    });

    const markAsViewed = () => {
      if (!isViewed) {
        const viewedOffers = localStorage.getItem('viewedOffers');
        const viewed = viewedOffers ? JSON.parse(viewedOffers) : [];
        viewed.push(offer.id);
        localStorage.setItem('viewedOffers', JSON.stringify(viewed));
        setIsViewed(true);
      }
    };

    // Calculate values
    const offeredValue = offer.offer_items?.reduce((sum: number, item: any) => 
      sum + (item.listing?.price || 0), 0) || 0;
    const requestedValue = offer.listing?.price || 0;

    useEffect(() => {
      const updateTimer = () => {
        const now = new Date().getTime();
        const expiresAt = new Date(offer.expires_at).getTime();
        const distance = expiresAt - now;

        if (distance < 0) {
          setTimeLeft("Utløpt");
          return;
        }

        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        setTimeLeft(`${hours}t ${minutes}m ${seconds}s`);
      };

      updateTimer();
      const interval = setInterval(updateTimer, 1000);

      return () => clearInterval(interval);
    }, [offer.expires_at]);

    // Fetch AI assessment
    const declineOfferMutation = useMutation({
      mutationFn: async () => {
        const { error } = await supabase
          .from('offers')
          .update({ status: 'rejected' })
          .eq('id', offer.id);

        if (error) throw error;

        // Send notification to offerer with reason
        await supabase.from('notifications').insert({
          user_id: offer.from_user_id,
          type: 'offer_declined',
          title: 'Tilbud avslått',
          message: `${currentUserProfile?.full_name} avslo tilbudet ditt. Grunn: ${declineReason}${declineNote ? `. ${declineNote}` : ''}`,
          link_url: `/offers/${offer.id}`
        });
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['offers-received'] });
        toast.success('Tilbud avslått');
        setShowDeclineDialog(false);
      },
      onError: (error: any) => {
        toast.error('Kunne ikke avslå tilbud: ' + error.message);
      }
    });

    const handleAccept = () => {
      navigate(`/arrange-meeting?offerId=${offer.id}`);
    };

    const handleDecline = () => {
      if (!declineReason) {
        toast.error('Vennligst velg en årsak');
        return;
      }
      declineOfferMutation.mutate();
    };

    useEffect(() => {
      const getAiAssessment = async () => {
        setIsLoadingAI(true);
        try {
          const { data, error } = await supabase.functions.invoke('offer-ai-assistant', {
            body: {
              offeredValue,
              requestedValue,
              userName: currentUserProfile?.full_name || 'venn'
            }
          });

          if (error) throw error;
          setAiAssessment(data.message);
        } catch (error) {
          console.error('Error fetching AI assessment:', error);
          // Fallback message
          const diff = offeredValue - requestedValue;
          if (diff > 0) {
            setAiAssessment(`Hei ${currentUserProfile?.full_name}! 🎉 Du tilbyr ${diff} coins ekstra - superfint!`);
          } else if (diff < 0) {
            setAiAssessment(`Yo ${currentUserProfile?.full_name}! 💎 Du får ${Math.abs(diff)} coins ekstra verdi her!`);
          } else {
            setAiAssessment(`Hei ${currentUserProfile?.full_name}! 🤝 Perfekt balansert bytte!`);
          }
        } finally {
          setIsLoadingAI(false);
        }
      };

      getAiAssessment();
    }, [offeredValue, requestedValue, currentUserProfile?.full_name]);

    return (
      <>
        <Card 
          className="overflow-hidden bg-[hsl(var(--offer-card))] border-0 shadow-md hover:shadow-lg transition-all"
        >
          {/* Collapsed View */}
          {!isExpanded && (
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <Avatar className="h-10 w-10 border-2 border-white shadow-sm flex-shrink-0">
                  <AvatarImage src={offer.from_profile?.avatar_url} />
                  <AvatarFallback className="bg-primary text-white font-semibold">
                    {offer.from_profile?.full_name?.[0]}
                  </AvatarFallback>
                </Avatar>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-sm truncate">{offer.from_profile?.full_name}</p>
                    {!isViewed && (
                      <Badge className="bg-red-500 text-white text-xs px-2 py-0.5 animate-pulse">
                        Ny
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      {timeLeft}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {offer.offer_items?.length || 0} leke{offer.offer_items?.length !== 1 ? 'r' : ''} for "{offer.listing?.title}"
                  </p>
                </div>

                {/* Expand Button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0"
                  onClick={() => {
                    setIsExpanded(true);
                    markAsViewed();
                  }}
                >
                  <ChevronDown className="h-5 w-5" />
                </Button>
              </div>
            </CardContent>
          )}

          {/* Expanded View */}
          {isExpanded && (
            <CardContent className="p-5">
              {/* Collapse Button */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-sm">Detaljer</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsExpanded(false)}
                >
                  <ChevronUp className="h-5 w-5" />
                </Button>
              </div>
            {/* Header with Avatar and Name */}
            <div className="flex items-center gap-3 mb-4">
              <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                <AvatarImage src={offer.from_profile?.avatar_url} />
                <AvatarFallback className="bg-primary text-white font-semibold">
                  {offer.from_profile?.full_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="font-semibold text-base">{offer.from_profile?.full_name}</p>
                <p className="text-sm text-muted-foreground">
                  vil bytte for din leke
                </p>
              </div>
            </div>

            {/* AI Assistant Assessment */}
            {isLoadingAI ? (
              <div className="mb-4 p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-500"></div>
                  <p className="text-sm text-muted-foreground">AI-assistenten tenker... 🤔</p>
                </div>
              </div>
            ) : aiAssessment && (
              <div className="mb-4 p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl border border-purple-500/20">
                <div className="flex items-start gap-2">
                  <span className="text-2xl">🤖</span>
                  <p className="text-sm font-medium text-foreground flex-1">{aiAssessment}</p>
                </div>
                <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                  <span>💰 Du tilbyr: {offeredValue} coins</span>
                  <span>🎯 Ønsket: {requestedValue} coins</span>
                </div>
              </div>
            )}

            {/* Swap Preview with Product Cards */}
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-1 gap-4">
                {/* What they're offering */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-xs font-medium text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
                      {offer.from_profile?.full_name} tilbyr
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {offer.offer_items?.map((item: any) => (
                      <div 
                        key={item.id} 
                        className="rounded-md bg-white shadow-md overflow-hidden"
                      >
                        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50 group">
                          <img
                            src={item.listing?.images?.[0] || '/placeholder.svg'}
                            alt={item.listing?.title}
                            className="object-cover w-full h-full"
                          />
                          {/* Info Button */}
                          <Button
                            variant="outline"
                            size="icon"
                            className="absolute bottom-2 left-2 bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-8 w-8 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingListing(item.listing);
                            }}
                          >
                            <Info className="h-4 w-4 text-gray-800" />
                          </Button>
                        </div>
                        <div className="p-2">
                          <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1">
                            {item.listing?.title}
                          </h4>
                          {item.listing?.price && (
                            <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                              <span>{item.listing.price} 💰</span>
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
                
                {/* What you're giving (their listing) */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="text-xs font-medium text-green-600 bg-green-100 px-3 py-1 rounded-full">
                      Din leke
                    </div>
                  </div>
                  <div className="rounded-md bg-white shadow-md overflow-hidden max-w-[200px] mx-auto">
                    <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-green-200 via-green-100 to-green-50 group">
                      <img
                        src={offer.listing?.images?.[0] || '/placeholder.svg'}
                        alt={offer.listing?.title}
                        className="object-cover w-full h-full"
                      />
                      {/* Info Button */}
                      <Button
                        variant="outline"
                        size="icon"
                        className="absolute bottom-2 left-2 bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-8 w-8 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingListing(offer.listing);
                        }}
                      >
                        <Info className="h-4 w-4 text-gray-800" />
                      </Button>
                    </div>
                    <div className="p-2">
                      <h4 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-2">
                        {offer.listing?.title}
                      </h4>
                      {offer.listing?.price && (
                        <div className="flex items-center gap-1 text-amber-600 font-semibold text-[10px]">
                          <span>{offer.listing.price} 💰</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Timer Badge */}
            <div className="flex items-center justify-center gap-2 mb-4 bg-[hsl(var(--offer-timer))]/10 border border-[hsl(var(--offer-timer))]/30 rounded-lg py-2">
              <Clock className="h-4 w-4 text-[hsl(var(--offer-timer))]" />
              <span className="text-sm font-semibold text-[hsl(var(--offer-timer))]">
                Utløper om {timeLeft}
              </span>
            </div>

            {/* View All Toys Button */}
            <Button
              variant="outline"
              className="w-full mb-4 border-2 border-primary/20"
              onClick={() => navigate(`/profile/${offer.from_user_id}`)}
            >
              <Package className="h-4 w-4 mr-2" />
              Se alle {offer.from_profile?.full_name}s leker
            </Button>

            {/* Action Buttons */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                className="bg-[hsl(var(--offer-decline))] hover:bg-[hsl(var(--offer-decline))]/90 text-white border-0 font-semibold"
                onClick={() => setShowDeclineDialog(true)}
              >
                Avslå
              </Button>
              <Button
                variant="outline"
                className="bg-[hsl(var(--offer-modify))] hover:bg-[hsl(var(--offer-modify))]/90 text-white border-0 font-semibold"
                onClick={() => setShowCounterOfferModal(true)}
              >
                Endre
              </Button>
              <Button
                className="bg-[hsl(var(--offer-accept))] hover:bg-[hsl(var(--offer-accept))]/90 text-white border-0 font-semibold"
                onClick={handleAccept}
              >
                Godta
              </Button>
            </div>
          </CardContent>
        )}
        </Card>

        {/* Listing Details Dialog */}
        <Dialog open={!!viewingListing} onOpenChange={() => setViewingListing(null)}>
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
                  onClick={() => setViewingListing(null)}
                >
                  Lukk
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Counter Offer Modal */}
        <CounterOfferModal
          open={showCounterOfferModal}
          onOpenChange={setShowCounterOfferModal}
          originalOffer={offer}
          offererId={offer.from_user_id}
        />

        {/* Decline Dialog */}
        <Dialog open={showDeclineDialog} onOpenChange={setShowDeclineDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Avslå tilbud</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Velg en årsak til at du avslår tilbudet fra {offer.from_profile?.full_name}:
              </p>

              <RadioGroup value={declineReason} onValueChange={setDeclineReason}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="not_interested" id="not_interested" />
                  <Label htmlFor="not_interested">Jeg er ikke interessert i dine leker</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="want_different" id="want_different" />
                  <Label htmlFor="want_different">Vil bytte med noe annet</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="cant_find" id="cant_find" />
                  <Label htmlFor="cant_find">Finner ikke min leke</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="toy_damaged" id="toy_damaged" />
                  <Label htmlFor="toy_damaged">Leken har blitt ødelagt</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="other" id="other" />
                  <Label htmlFor="other">Annen grunn</Label>
                </div>
              </RadioGroup>

              {declineReason === 'other' && (
                <div>
                  <Label htmlFor="decline-note">Beskriv årsaken (valgfritt)</Label>
                  <Textarea
                    id="decline-note"
                    value={declineNote}
                    onChange={(e) => setDeclineNote(e.target.value)}
                    placeholder="Skriv din grunn her..."
                    className="mt-2"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowDeclineDialog(false)}
                >
                  Avbryt
                </Button>
                <Button
                  className="flex-1 bg-[hsl(var(--offer-decline))] hover:bg-[hsl(var(--offer-decline))]/90"
                  onClick={handleDecline}
                  disabled={declineOfferMutation.isPending}
                >
                  {declineOfferMutation.isPending ? 'Avslår...' : 'Avslå tilbud'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--offer-bg))] pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">Bytteforslag</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Section Header */}
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-1">Innkommende forslag</h2>
          <p className="text-sm text-muted-foreground">
            Du har 24 timer på å svare før de utløper
          </p>
        </div>

        {/* Offers List */}
        <div className="space-y-4">
          {receivedLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : receivedOffers && receivedOffers.length > 0 ? (
            receivedOffers.map((offer: any) => (
              <OfferCard key={offer.id} offer={offer} currentUserProfile={currentUserProfile} />
            ))
          ) : (
            <Card className="bg-[hsl(var(--offer-card))] border-0 shadow-md">
              <CardContent className="p-12">
                <p className="text-center text-muted-foreground">
                  Ingen aktive bytteforslag
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default OffersPage;
