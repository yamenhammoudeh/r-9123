import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, MapPin, Heart, Flag, Share2, MessageSquare } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import MakeOfferDialog from "@/components/MakeOfferDialog";

const ListingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [showOfferDialog, setShowOfferDialog] = useState(false);

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          profiles:user_id (
            id,
            full_name,
            avatar_url,
            location
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  const handleMessage = async () => {
    if (!user || !listing) return;
    
    // Create conversation or navigate to existing
    const { data: existingConv } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listing.id)
      .single();

    if (existingConv) {
      navigate(`/messages/${existingConv.id}`);
    } else {
      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert({ listing_id: listing.id })
        .select()
        .single();

      if (error) {
        toast({ title: "Feil", description: "Kunne ikke starte samtale", variant: "destructive" });
        return;
      }

      // Add participants
      await supabase.from('conversation_participants').insert([
        { conversation_id: newConv.id, user_id: user.id },
        { conversation_id: newConv.id, user_id: listing.user_id }
      ]);

      navigate(`/messages/${newConv.id}`);
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const { error } = await supabase
      .from('favorites')
      .insert({ user_id: user.id, listing_id: id! });

    if (error) {
      if (error.code === '23505') {
        toast({ title: "Allerede i favoritter", description: "Du har allerede lagret denne annonsen" });
      } else {
        toast({ title: "Feil", description: error.message, variant: "destructive" });
      }
    } else {
      toast({ title: "Lagret!", description: "Annonse lagt til i favoritter" });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse space-y-4">
          <div className="h-64 bg-muted rounded-lg"></div>
          <div className="h-8 bg-muted rounded w-3/4"></div>
          <div className="h-4 bg-muted rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-6 text-center">
          <p className="text-muted-foreground">Annonse ikke funnet</p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Tilbake til hjem
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Annonse detaljer</h1>
        </div>
      </div>

      <div className="container max-w-4xl py-6 space-y-6">
        {/* Image Carousel */}
        {listing.images && listing.images.length > 0 && (
          <Carousel className="w-full">
            <CarouselContent>
              {listing.images.map((image, index) => (
                <CarouselItem key={index}>
                  <div className="aspect-square overflow-hidden rounded-lg">
                    <img
                      src={image}
                      alt={`${listing.title} - bilde ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            {listing.images.length > 1 && (
              <>
                <CarouselPrevious />
                <CarouselNext />
              </>
            )}
          </Carousel>
        )}

        {/* Title and Price */}
        <div>
          <h2 className="text-3xl font-bold mb-2">{listing.title}</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={listing.listing_type === 'swap' ? 'default' : listing.listing_type === 'sell' ? 'secondary' : 'outline'}>
              {listing.listing_type === 'swap' ? 'Bytte' : listing.listing_type === 'sell' ? 'Selges' : 'Gis bort'}
            </Badge>
            {listing.listing_type === 'sell' && listing.price && (
              <span className="text-2xl font-bold">{listing.price} kr</span>
            )}
            <Badge variant="outline">{listing.condition}</Badge>
          </div>
        </div>

        {/* Seller Info */}
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={listing.profiles?.avatar_url} />
              <AvatarFallback>{listing.profiles?.full_name?.[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-semibold">{listing.profiles?.full_name}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {listing.location}
              </p>
            </div>
            <Button onClick={handleMessage} disabled={user?.id === listing.user_id}>
              <MessageSquare className="h-4 w-4 mr-2" />
              Melding
            </Button>
          </CardContent>
        </Card>

        {/* Description */}
        <Card>
          <CardContent className="p-6">
            <h3 className="font-semibold mb-2">Beskrivelse</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{listing.description}</p>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-2">
          <Button 
            className="flex-1" 
            onClick={() => setShowOfferDialog(true)} 
            disabled={user?.id === listing.user_id}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            {listing.listing_type === 'swap' ? 'Foreslå bytte' : listing.listing_type === 'sell' ? 'Gi tilbud' : 'Be om leke'}
          </Button>
          <Button variant="outline" size="icon" onClick={handleFavorite}>
            <Heart className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon">
            <Share2 className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon">
            <Flag className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {listing && (
        <MakeOfferDialog
          open={showOfferDialog}
          onOpenChange={setShowOfferDialog}
          listingId={listing.id}
          sellerId={listing.user_id}
          listingTitle={listing.title}
        />
      )}
    </div>
  );
};

export default ListingDetailPage;
