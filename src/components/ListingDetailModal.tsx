import { hasLocationConsent } from "@/lib/locationConsent";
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
import { BuyWizard } from "@/components/BuyWizard";
import ReportDialog from "@/components/ReportDialog";
import ReviewDialog from "@/components/ReviewDialog";
import { ZoomableImage } from "@/components/ZoomableImage";
import { ToyDetailSheet as ToySwipeCard } from "@/components/ToyDetailSheet";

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
  /** Open the swap or buy flow right away (from the quick buttons on a list card). */
  initialAction?: "swap" | "buy";
}

const ListingDetailModal = ({ open, onOpenChange, listingId, initialAction }: ListingDetailModalProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [showBuy, setShowBuy] = useState(false);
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
    if (navigator.geolocation && hasLocationConsent()) {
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

  const startSwap = () => {
    if (!user) {
      navigate("/auth");
      onOpenChange(false);
      return;
    }
    setShowOfferDialog(true);
  };
  const startBuy = () => {
    if (!user) {
      navigate("/auth");
      onOpenChange(false);
      return;
    }
    setShowBuy(true);
  };

  // Quick action from a list card: open the right flow as soon as the toy has loaded.
  const [autoDone, setAutoDone] = useState<string | null>(null);
  useEffect(() => {
    if (!open || !listing || !initialAction || autoDone === listing.id + initialAction) return;
    setAutoDone(listing.id + initialAction);
    if (initialAction === "buy" && Number(listing.price || 0) > 0) startBuy();
    else if (initialAction === "swap") startSwap();
  }, [open, listing, initialAction]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ToySwipeCard
      open={open}
      onClose={() => onOpenChange(false)}
      listing={listing}
      isLoading={isLoading}
      distance={distance}
      averageRating={averageRating}
      reviewCount={sellerReviews?.length || 0}
      isOwn={user?.id === listing?.user_id}
      canReview={!!user && user.id !== listing?.user_id}
      onSwap={startSwap}
      onBuy={startBuy}
      onMessage={handleMessage}
      onFavorite={handleFavorite}
      onReport={() => setShowReportDialog(true)}
      onReview={() => setShowReviewDialog(true)}
      onSeller={() => {
        if (!listing) return;
        navigate(`/user/${listing.user_id}`);
        onOpenChange(false);
      }}
    >
      {listing && (
        <>
          <SwapOfferWizard
            open={showOfferDialog}
            onOpenChange={setShowOfferDialog}
            targetListingId={listing.id}
            sellerId={listing.user_id}
            listingTitle={listing.title}
          />
          {showBuy && <BuyWizard open={showBuy} onOpenChange={setShowBuy} listing={listing} />}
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
    </ToySwipeCard>
  );
};

export default ListingDetailModal;
