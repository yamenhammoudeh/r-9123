import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Clock } from "lucide-react";
import { useEffect, useState } from "react";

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
      <Card 
        className="overflow-hidden cursor-pointer hover:shadow-lg transition-all bg-[hsl(var(--offer-card))] border-0 shadow-md"
        onClick={() => navigate(`/offers/${offer.id}`)}
      >
        <CardContent className="p-5">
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
                vil bytte for din <span className="font-medium text-foreground">{offer.listing?.title}</span>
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

          {/* Offered Items Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {offer.offer_items?.slice(0, 4).map((item: any, idx: number) => (
              <div key={item.id} className="relative">
                <img
                  src={item.listing?.images?.[0] || '/placeholder.svg'}
                  alt={item.listing?.title}
                  className="w-full h-28 object-cover rounded-xl"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent rounded-b-xl p-2">
                  <p className="text-white text-xs font-medium truncate">{item.listing?.title}</p>
                </div>
              </div>
            ))}
            {offer.offer_items?.length > 4 && (
              <div className="bg-muted rounded-xl flex items-center justify-center h-28">
                <p className="text-2xl font-bold text-muted-foreground">+{offer.offer_items.length - 4}</p>
              </div>
            )}
          </div>

          {/* Timer Badge */}
          <div className="flex items-center justify-center gap-2 mb-4 bg-[hsl(var(--offer-timer))]/10 border border-[hsl(var(--offer-timer))]/30 rounded-lg py-2">
            <Clock className="h-4 w-4 text-[hsl(var(--offer-timer))]" />
            <span className="text-sm font-semibold text-[hsl(var(--offer-timer))]">
              Utløper om {timeLeft}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="outline"
              className="bg-[hsl(var(--offer-decline))] hover:bg-[hsl(var(--offer-decline))]/90 text-white border-0 font-semibold"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/offers/${offer.id}`);
              }}
            >
              Avslå
            </Button>
            <Button
              variant="outline"
              className="bg-[hsl(var(--offer-modify))] hover:bg-[hsl(var(--offer-modify))]/90 text-white border-0 font-semibold"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/offers/${offer.id}`);
              }}
            >
              Endre
            </Button>
            <Button
              className="bg-[hsl(var(--offer-accept))] hover:bg-[hsl(var(--offer-accept))]/90 text-white border-0 font-semibold"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/offers/${offer.id}`);
              }}
            >
              Godta
            </Button>
          </div>
        </CardContent>
      </Card>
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
