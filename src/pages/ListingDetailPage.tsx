import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, MapPin, Heart, Flag, Share2, MessageSquare, Star } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import MakeOfferDialog from "@/components/MakeOfferDialog";
import ReportDialog from "@/components/ReportDialog";
import ReviewDialog from "@/components/ReviewDialog";

const ListingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [showReviewDialog, setShowReviewDialog] = useState(false);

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

  // Get reviews for seller
  const { data: sellerReviews } = useQuery({
    queryKey: ['seller-reviews', listing?.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          rating, 
          comment, 
          created_at, 
          reviewer:profiles!reviews_reviewer_id_fkey(full_name)
        `)
        .eq('reviewed_id', listing!.user_id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      return data;
    },
    enabled: !!listing?.user_id
  });

  const averageRating = sellerReviews?.length
    ? (sellerReviews.reduce((sum, r) => sum + r.rating, 0) / sellerReviews.length).toFixed(1)
    : null;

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
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-background pb-20">
      {/* Image Section with Gradient Background */}
      <div className="relative bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
        {listing.images && listing.images.length > 0 && (
          <Carousel className="w-full">
            <CarouselContent>
              {listing.images.map((image, index) => (
                <CarouselItem key={index}>
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={image}
                      alt={`${listing.title} - bilde ${index + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            {listing.images.length > 1 && (
              <>
                <CarouselPrevious className="left-4" />
                <CarouselNext className="right-4" />
              </>
            )}
          </Carousel>
        )}
        
        {/* Overlay Controls */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
          <Button 
            variant="secondary" 
            size="icon" 
            onClick={() => navigate(-1)}
            className="bg-white/90 hover:bg-white shadow-lg"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Button 
            variant="secondary" 
            size="icon" 
            onClick={handleFavorite}
            className="bg-white/90 hover:bg-white shadow-lg"
          >
            <Heart className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="px-4 -mt-6 space-y-4 pb-6">
        {/* Title and Badges */}
        <Card className="shadow-lg">
          <CardContent className="p-5">
            <h1 className="text-2xl font-bold mb-3">{listing.title}</h1>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge 
                className={`px-3 py-1 text-sm ${
                  listing.listing_type === 'swap' 
                    ? 'bg-orange-100 text-orange-700 border-orange-200' 
                    : listing.listing_type === 'sell' 
                    ? 'bg-blue-100 text-blue-700 border-blue-200' 
                    : 'bg-green-100 text-green-700 border-green-200'
                }`}
              >
                {listing.listing_type === 'swap' ? '🔄 Bytte' : listing.listing_type === 'sell' ? '💰 Selges' : '🎁 Gis bort'}
              </Badge>
              <Badge className="px-3 py-1 text-sm bg-purple-100 text-purple-700 border-purple-200">
                ⭐ {listing.condition}
              </Badge>
            </div>
            {listing.listing_type === 'sell' && listing.price && (
              <div className="mt-3 text-3xl font-bold text-primary">{listing.price} kr</div>
            )}
          </CardContent>
        </Card>

        {/* Seller Info Card */}
        <Card className="shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <Avatar className="h-14 w-14">
                <AvatarImage src={listing.profiles?.avatar_url} />
                <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                  {listing.profiles?.full_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-lg">{listing.profiles?.full_name}</p>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {listing.location}
                </p>
                {averageRating && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-semibold">{averageRating}</span>
                    <span className="text-xs text-muted-foreground">({sellerReviews?.length})</span>
                  </div>
                )}
              </div>
              <Button 
                onClick={handleMessage} 
                disabled={user?.id === listing.user_id}
                size="sm"
                className="shrink-0"
              >
                <MessageSquare className="h-4 w-4 mr-1.5" />
                Melding
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Description Card */}
        <Card className="shadow-lg">
          <CardContent className="p-5">
            <h3 className="font-bold text-lg mb-3">Beskrivelse</h3>
            <p className="text-foreground/80 whitespace-pre-wrap leading-relaxed">
              {listing.description}
            </p>
          </CardContent>
        </Card>

        {/* Review Section */}
        {sellerReviews && sellerReviews.length > 0 && (
          <Card className="shadow-lg">
            <CardContent className="p-5">
              <h4 className="font-bold text-lg mb-3">Nylige vurderinger</h4>
              <div className="space-y-3">
                {sellerReviews.slice(0, 3).map((review, idx) => (
                  <div key={idx} className="pb-3 border-b last:border-b-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="flex">
                        {[...Array(review.rating)].map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <span className="text-sm font-medium">
                        {review.reviewer?.full_name}
                      </span>
                    </div>
                    {review.comment && (
                      <p className="text-sm text-muted-foreground">{review.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          <Button 
            className="w-full h-12 text-base font-semibold shadow-lg" 
            onClick={() => setShowOfferDialog(true)} 
            disabled={user?.id === listing.user_id}
            variant={listing.listing_type === 'swap' ? 'secondary' : 'default'}
          >
            {listing.listing_type === 'swap' ? '🔄 Foreslå bytte' : listing.listing_type === 'sell' ? '💰 Kjøp nå' : '🎁 Be om leke'}
          </Button>

          <div className="flex gap-2 justify-center">
            <Button 
              variant="outline" 
              size="icon" 
              className="h-12 w-12 rounded-full bg-white shadow-md"
              onClick={handleFavorite}
            >
              <Heart className="h-5 w-5" />
            </Button>
            <Button 
              variant="outline" 
              size="icon"
              className="h-12 w-12 rounded-full bg-white shadow-md"
            >
              <Share2 className="h-5 w-5" />
            </Button>
            <Button 
              variant="outline" 
              size="icon"
              className="h-12 w-12 rounded-full bg-white shadow-md"
              onClick={() => setShowReportDialog(true)}
            >
              <Flag className="h-5 w-5" />
            </Button>
          </div>

          {user && user.id !== listing.user_id && (
            <Button 
              variant="outline" 
              className="w-full h-12"
              onClick={() => setShowReviewDialog(true)}
            >
              <Star className="h-4 w-4 mr-2" />
              Gi vurdering til selger
            </Button>
          )}
        </div>
      </div>


      {listing && (
        <>
          <MakeOfferDialog
            open={showOfferDialog}
            onOpenChange={setShowOfferDialog}
            listingId={listing.id}
            sellerId={listing.user_id}
            listingTitle={listing.title}
          />
          
          <ReportDialog
            open={showReportDialog}
            onOpenChange={setShowReportDialog}
            reportedUserId={listing.user_id}
            reportedListingId={listing.id}
          />

          <ReviewDialog
            open={showReviewDialog}
            onOpenChange={setShowReviewDialog}
            reviewedUserId={listing.user_id}
            listingId={listing.id}
          />
        </>
      )}
    </div>
  );
};

export default ListingDetailPage;
