import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Heart, Flag, Share2, MessageSquare, Star, ArrowLeftRight, ZoomIn } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogOverlay } from "@/components/ui/dialog";
import SwapOfferWizard from "@/components/SwapOfferWizard";
import ReportDialog from "@/components/ReportDialog";
import ReviewDialog from "@/components/ReviewDialog";
import { motion, AnimatePresence } from "framer-motion";

// Calculate distance between two coordinates using Haversine formula
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

interface ListingDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listingId: string;
}

const ListingDetailModal = ({ open, onOpenChange, listingId }: ListingDetailModalProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [showImageZoom, setShowImageZoom] = useState(false);
  const [zoomedImageIndex, setZoomedImageIndex] = useState(0);
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(true);

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing', listingId],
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
        .eq('id', listingId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!listingId && open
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

  // Get user's location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude
          });
          setLoadingLocation(false);
        },
        (error) => {
          console.log('Could not get user location:', error);
          setLoadingLocation(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      setLoadingLocation(false);
    }
  }, []);

  // Calculate distance when we have both user location and listing coordinates
  useEffect(() => {
    if (userLocation && listing?.latitude && listing?.longitude) {
      const dist = calculateDistance(
        userLocation.lat,
        userLocation.lon,
        Number(listing.latitude),
        Number(listing.longitude)
      );
      setDistance(Math.round(dist));
    }
  }, [userLocation, listing]);

  const handleMessage = async () => {
    if (!user) {
      navigate('/auth');
      onOpenChange(false);
      return;
    }
    
    if (!listing) return;
    
    // Create conversation or navigate to existing
    const { data: existingConv } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listing.id)
      .single();

    if (existingConv) {
      navigate(`/messages/${existingConv.id}`);
      onOpenChange(false);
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
      onOpenChange(false);
    }
  };

  const handleFavorite = async () => {
    if (!user) {
      navigate('/auth');
      onOpenChange(false);
      return;
    }

    const { error } = await supabase
      .from('favorites')
      .insert({ user_id: user.id, listing_id: listingId! });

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

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogOverlay className="bg-black/80" />
      <DialogContent className="h-[95vh] max-h-[95vh] w-full max-w-full m-0 p-0 rounded-t-3xl overflow-hidden border-0 sm:rounded-t-3xl [&>button]:hidden">
        {/* Custom Close Button - Centered and Sticky */}
        <div className="sticky top-0 z-50 flex justify-center pt-4 pb-2 bg-gradient-to-b from-background to-transparent pointer-events-none">
          <Button
            variant="outline"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="pointer-events-auto bg-background hover:bg-muted border-2 shadow-2xl rounded-full h-12 w-12"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>
        </div>
        
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="h-full overflow-y-auto bg-background -mt-16 pt-16"
        >
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="animate-pulse space-y-4 p-4 w-full">
                <div className="h-64 bg-muted rounded-lg"></div>
                <div className="h-8 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </div>
            </div>
          ) : !listing ? (
            <div className="h-full flex items-center justify-center p-4">
              <Card className="p-6 text-center">
                <p className="text-muted-foreground">Annonse ikke funnet</p>
                <Button onClick={() => onOpenChange(false)} className="mt-4">
                  Lukk
                </Button>
              </Card>
            </div>
          ) : (
            <>
              {/* Full Width Image Section */}
              <div className="relative w-full bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
                {listing.images && listing.images.length > 0 && (
                  <Carousel className="w-full">
                    <CarouselContent>
                      {listing.images.map((image, index) => (
                        <CarouselItem key={index}>
                          <div className="aspect-square w-full overflow-hidden relative group">
                            <img
                              src={image}
                              alt={`${listing.title} - bilde ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {/* Zoom Button */}
                            <Button
                              variant="outline"
                              size="icon"
                              className="absolute bottom-4 right-4 bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-12 w-12 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => {
                                setZoomedImageIndex(index);
                                setShowImageZoom(true);
                              }}
                            >
                              <ZoomIn className="h-6 w-6 text-gray-800" />
                            </Button>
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
                <div className="absolute top-4 left-4 right-4 flex justify-end items-start z-10">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    onClick={handleFavorite}
                    className="bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-12 w-12 backdrop-blur-sm"
                  >
                    <Heart className="h-6 w-6 text-red-500" />
                  </Button>
                </div>
              </div>

              {/* Single Continuous Card with All Content */}
              <div className="px-4 py-4 pb-24">
                <Card className="shadow-lg overflow-hidden">
                  <CardContent className="p-6 space-y-6">
                    {/* Title Section */}
                    <div>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <h1 className="text-2xl font-bold text-[#0EA5E9]">{listing.title}</h1>
                        {listing.status === 'sold' && (
                          <Badge variant="destructive" className="text-sm">SOLGT</Badge>
                        )}
                        {listing.status === 'swapped' && (
                          <Badge variant="destructive" className="text-sm">BYTTET</Badge>
                        )}
                        {listing.status === 'inactive' && (
                          <Badge variant="secondary" className="text-sm">INAKTIV</Badge>
                        )}
                        <div className="flex gap-1">
                          {listing.listing_type === 'swap' && <span className="text-xl">🔄</span>}
                          {listing.condition && <span className="text-xl">⭐</span>}
                        </div>
                      </div>
                      <p className="text-base text-muted-foreground">
                        {listing.listing_type === 'swap' ? 'Bytte!' : listing.listing_type === 'sell' ? 'Til salgs!' : 'Gratis!'}
                      </p>
                    </div>

                    {/* Description Section */}
                    <div>
                      <h3 className="font-semibold text-base mb-2">Description</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {listing.description}
                      </p>
                    </div>

                    {/* Seller Info Section */}
                    <div 
                      className="flex items-center gap-3 py-2 cursor-pointer hover:bg-accent/50 rounded-lg px-2 -mx-2 transition-colors"
                      onClick={() => {
                        navigate(`/user/${listing.user_id}`);
                        onOpenChange(false);
                      }}
                    >
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={listing.profiles?.avatar_url} />
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {listing.profiles?.full_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-base">{listing.profiles?.full_name}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {listing.location}
                          {loadingLocation && listing.latitude && listing.longitude && (
                            <span className="text-xs"> (Beregner avstand...)</span>
                          )}
                          {!loadingLocation && distance !== null && (
                            <span className="font-semibold text-primary"> · {distance} km unna</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Price and Action Buttons */}
                    <div className="flex items-center gap-3 pt-2">
                      {listing.listing_type === 'sell' && listing.price && (
                        <div className="text-2xl font-bold text-primary flex-shrink-0">
                          ${listing.price}
                        </div>
                      )}
                      
                      {listing.listing_type === 'swap' && (
                        <Button 
                          variant="secondary"
                          className="flex-1 h-11 text-base font-semibold bg-secondary hover:bg-secondary/90"
                          onClick={handleMessage}
                          disabled={user?.id === listing.user_id}
                        >
                          <MessageSquare className="h-5 w-5 mr-2" />
                          Melding
                        </Button>
                      )}
                      
                      <Button 
                        className="flex-1 h-11 text-base font-semibold"
                        onClick={() => {
                          if (!user) {
                            navigate('/auth');
                            onOpenChange(false);
                            return;
                          }
                          setShowOfferDialog(true);
                        }}
                        disabled={user?.id === listing.user_id}
                      >
                        <ArrowLeftRight className="h-5 w-5 mr-2" />
                        Bytte
                      </Button>
                    </div>

                    {/* Additional Actions */}
                    <div className="flex gap-3 justify-center pt-2 border-t">
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="h-10 w-10 rounded-full"
                        onClick={handleFavorite}
                      >
                        <Heart className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon"
                        className="h-10 w-10 rounded-full"
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon"
                        className="h-10 w-10 rounded-full"
                        onClick={() => setShowReportDialog(true)}
                      >
                        <Flag className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Review Button */}
                    {user && user.id !== listing.user_id && (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => setShowReviewDialog(true)}
                      >
                        <Star className="h-4 w-4 mr-2" />
                        Gi vurdering til selger
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Image Zoom Dialog */}
              <Dialog open={showImageZoom} onOpenChange={setShowImageZoom}>
                <DialogContent className="max-w-4xl w-full p-0 bg-black/95">
                  <div className="relative w-full h-[80vh] flex items-center justify-center">
                    <img
                      src={listing.images?.[zoomedImageIndex]}
                      alt={`${listing.title} - zoomed`}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </DialogContent>
              </Dialog>

              {listing && (
                <>
                  <SwapOfferWizard
                    open={showOfferDialog}
                    onOpenChange={setShowOfferDialog}
                    targetListingId={listing.id}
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
            </>
          )}
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};

export default ListingDetailModal;
