import { requireLogin } from "@/lib/loginPrompt";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatDistanceToNow } from "date-fns";
import { nb } from "date-fns/locale";
import { playRetroClickSound } from "@/lib/soundEffects";
import { MapPin, Heart, MessageCircle, ArrowLeftRight, Bookmark, MoreVertical, ZoomIn, Coins, Gift, User, Eye, EyeOff, FolderPlus, ShoppingCart } from "lucide-react";
import { BuyWizard } from "./BuyWizard";
import { ChatDialog } from "./ChatDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import PublicProfileDialog from "./PublicProfileDialog";
import { ZoomableImage } from "@/components/ZoomableImage";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import SwapOfferWizard from "@/components/SwapOfferWizard";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { LikesDisplay } from "./LikesDisplay";
import { SaveToFolderDialog } from "./SaveToFolderDialog";
import { VintagePriceTag } from "./VintagePriceTag";
import { useCurrency } from "@/contexts/CurrencyContext";

interface ToyFeedCardProps {
  listing: any;
  onClick?: () => void;
  userLocation?: { lat: number; lng: number } | null;
}


// likes has no foreign key to profiles on the self-hosted DB, so fetch the two separately.
async function fetchLikesWithProfiles(listingId: string) {
  const { data: likes } = await supabase.from('likes').select('user_id').eq('listing_id', listingId);
  if (!likes?.length) return likes ?? [];
  const ids = [...new Set(likes.map((l) => l.user_id))];
  const { data: profiles } = await supabase.from('profiles').select('id, full_name, avatar_url').in('id', ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  return likes.map((l) => ({ user_id: l.user_id, profiles: byId.get(l.user_id) ?? null }));
}

const ToyFeedCard = ({ listing, onClick, userLocation }: ToyFeedCardProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [showImageZoom, setShowImageZoom] = useState(false);
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [likesCount, setLikesCount] = useState(listing.likes_count || 0);
  const [likes, setLikes] = useState<any[]>([]);
  const [followerIds, setFollowerIds] = useState<string[]>([]);
  const [showBuy, setShowBuy] = useState(false);
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [hiddenUsers, setHiddenUsers] = useState<string[]>([]);
  const { currentCurrency, formatPrice } = useCurrency();

  // Check if user has liked this listing and fetch all likes
  useEffect(() => {
    const checkUserLikeAndFetchLikes = async () => {
      // Fetch all likes with profiles
      const likesData = await fetchLikesWithProfiles(listing.id);

      if (likesData) {
        setLikes(likesData);
      }

      if (!user) {
        setIsLiked(false);
        return;
      }

      // Check if current user has liked
      const { data, error } = await supabase
        .from('likes')
        .select('id')
        .eq('listing_id', listing.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        setIsLiked(true);
      }

      // Fetch user's followers
      const { data: followersData } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id);

      if (followersData) {
        setFollowerIds(followersData.map(f => f.following_id));
      }
    };

    checkUserLikeAndFetchLikes();
  }, [listing.id, user]);

  // Load save state from favorites table
  useEffect(() => {
    const checkUserSave = async () => {
      if (!user) {
        setIsSaved(false);
        return;
      }

      const { data, error } = await supabase
        .from('favorites')
        .select('id')
        .eq('listing_id', listing.id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        setIsSaved(true);
      }
    };

    checkUserSave();
  }, [listing.id, user]);

  // Load hidden users from localStorage
  useEffect(() => {
    const hidden = JSON.parse(localStorage.getItem('hiddenUsers') || '[]');
    setHiddenUsers(hidden);
  }, []);

  // Calculate distance using Haversine formula
  const calculateDistance = () => {
    if (!userLocation || !listing.latitude || !listing.longitude) {
      return null;
    }

    const R = 6371; // Earth's radius in km
    const dLat = (listing.latitude - userLocation.lat) * Math.PI / 180;
    const dLon = (listing.longitude - userLocation.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(userLocation.lat * Math.PI / 180) * Math.cos(listing.latitude * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;

    if (distance < 1) {
      return `${Math.round(distance * 1000)}m unna`;
    }
    return `${Math.round(distance)}km unna`;
  };

  const toggleLike = async () => {
    if (!user) {
      requireLogin("Logg inn for å like", "Logg inn eller lag en konto for å like produkter.");
      return;
    }

    const newLikedState = !isLiked;
    const previousCount = likesCount;
    const previousLikes = [...likes];
    
    // Optimistic update
    setIsLiked(newLikedState);
    setLikesCount(prev => newLikedState ? prev + 1 : prev - 1);

    try {
      if (newLikedState) {
        const { error } = await supabase
          .from('likes')
          .insert({ user_id: user.id, listing_id: listing.id });
        
        if (error) throw error;

        // Fetch updated likes with profiles
        const updatedLikes = await fetchLikesWithProfiles(listing.id);

        if (updatedLikes) {
          setLikes(updatedLikes);
        }
      } else {
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('user_id', user.id)
          .eq('listing_id', listing.id);
        
        if (error) throw error;

        // Remove from likes list
        setLikes(prev => prev.filter(like => like.user_id !== user.id));
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert on error
      setIsLiked(!newLikedState);
      setLikesCount(previousCount);
      setLikes(previousLikes);
      toast({
        title: "Feil",
        description: "Kunne ikke like produktet. Prøv igjen.",
        variant: "destructive",
      });
    }
  };

  const toggleSave = () => {
    if (!user) {
      requireLogin("Logg inn for å lagre", "Logg inn eller lag en konto for å lagre favoritter.");
      return;
    }

    const saves = JSON.parse(localStorage.getItem('savedListings') || '[]');
    if (isSaved) {
      const updated = saves.filter((id: string) => id !== listing.id);
      localStorage.setItem('savedListings', JSON.stringify(updated));
      toast({
        title: "Fjernet fra favoritter",
      });
    } else {
      saves.push(listing.id);
      localStorage.setItem('savedListings', JSON.stringify(saves));
      toast({
        title: "Lagt til favoritter",
      });
    }
    setIsSaved(!isSaved);
  };

  const handleSwapClick = () => {
    if (!user) {
      requireLogin("Logg inn for å bytte", "Logg inn eller lag en konto for å bytte produkter.");
      return;
    }
    setShowOfferDialog(true);
  };

  const handleChatClick = () => {
    if (!user) {
      requireLogin("Logg inn for å chatte", "Logg inn eller lag en konto for å sende meldinger.");
      return;
    }

    setChatDialogOpen(true);
  };

  const handleHideUser = () => {
    const hidden = JSON.parse(localStorage.getItem('hiddenUsers') || '[]');
    if (!hidden.includes(listing.user_id)) {
      hidden.push(listing.user_id);
      localStorage.setItem('hiddenUsers', JSON.stringify(hidden));
      setHiddenUsers(hidden);
      toast({
        title: "Bruker skjult",
        description: "Leker fra denne brukeren vil ikke vises lenger. Du kan angre dette i innstillinger.",
      });
      window.location.reload(); // Refresh to hide listings
    }
  };

  const handleViewSellerProfile = () => {
    setShowProfileDialog(true);
  };

  const handleViewSellerListings = () => {
    navigate(`/search?seller=${listing.user_id}`);
  };

  const handleSaveToFolder = () => {
    if (!user) {
      requireLogin("Logg inn for å lagre", "Logg inn eller lag en konto for å lagre i mapper.");
      return;
    }
    
    setShowFolderDialog(true);
  };

  const handleCardClick = () => {
    playRetroClickSound({
      listing_type: listing.listing_type,
      price: listing.price
    });
    onClick?.();
  };

  const getListingTypeBadge = () => {
    if (listing.listing_type === 'sell' && listing.price) {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          {currentCurrency?.code === 'coins' && <Coins className="w-3 h-3" />}
          {formatPrice(Number(listing.price))}
        </Badge>
      );
    }
    if (listing.listing_type === 'giveaway') {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Gift className="w-3 h-3" />
          Gratis!
        </Badge>
      );
    }
    return null;
  };

  const description = listing.description || '';
  const shouldTruncate = description.length > 100;
  const displayDescription = showFullDescription || !shouldTruncate 
    ? description 
    : description.slice(0, 100) + '...';

  const timeAgo = listing.created_at 
    ? formatDistanceToNow(new Date(listing.created_at), { addSuffix: true, locale: nb })
    : '';

  const sellerName = listing.profiles?.full_name || 'Ukjent bruker';
  const sellerInitial = sellerName.charAt(0).toUpperCase();

  return (
    <>
      <div className="bg-card rounded-[24px] ring-1 ring-border/70 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-2.5">
          <div className="flex items-center gap-2.5">
            <Avatar 
              className="h-9 w-9 cursor-pointer ring-2 ring-primary/20" 
              onClick={(e) => {
                e.stopPropagation();
                setShowProfileDialog(true);
              }}
            >
              <AvatarImage src={listing.profiles?.avatar_url || ""} />
              <AvatarFallback className="text-xs font-semibold bg-primary/10">{sellerInitial}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span 
                className="text-sm font-semibold text-foreground cursor-pointer hover:underline"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowProfileDialog(true);
                }}
              >
                {sellerName}
              </span>
              {calculateDistance() && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {calculateDistance()}
                </span>
              )}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={handleViewSellerProfile}>
                <User className="mr-2 h-4 w-4" />
                <span>Vis profil</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleViewSellerListings}>
                <Eye className="mr-2 h-4 w-4" />
                <span>Vis alle leker fra selger</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSaveToFolder}>
                <FolderPlus className="mr-2 h-4 w-4" />
                <span>Lagre i mappe</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleHideUser} className="text-destructive">
                <EyeOff className="mr-2 h-4 w-4" />
                <span>Skjul leker fra denne brukeren</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Image */}
        <div 
          className="relative aspect-square overflow-hidden bg-muted cursor-pointer group"
          onClick={handleCardClick}
        >
          <img
            src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'}
            alt={listing.title}
            className="object-cover w-full h-full"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800';
            }}
          />
          
          {/* Vintage Price Tag - Show for ALL listings with price */}
          {listing.price && listing.price > 0 && (
            <VintagePriceTag price={listing.price} position="top-left" />
          )}
          
          {/* Giveaway Tag - only for giveaways without price */}
          {listing.listing_type === 'giveaway' && (!listing.price || listing.price === 0) && (
            <div className="absolute top-3 left-3 bg-[hsl(var(--accent))] text-accent-foreground font-bold px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5 z-10">
              <Gift className="h-5 w-5" />
              <span className="text-sm">Gratis</span>
            </div>
          )}
          
          {/* Time ago - Bottom Left */}
          {timeAgo && (
            <div className="absolute bottom-3 left-3 bg-primary/70 backdrop-blur-sm text-primary-foreground px-2.5 py-1 rounded-full text-xs font-medium">
              {timeAgo}
            </div>
          )}
          
          {/* Til bytte Button - Top Right (only for swap listings) */}
          {listing.listing_type === 'swap' && (
            <Button
              className="absolute top-3 right-3 bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold rounded-full px-4 min-h-11 h-auto text-sm shadow-md"
              onClick={(e) => {
                e.stopPropagation();
                handleSwapClick();
              }}
            >
              <ArrowLeftRight className="h-4 w-4 mr-1" />
              Til bytte
            </Button>
          )}

          {/* Zoom Button - Bottom Right */}
          <Button
            variant="outline"
            size="icon"
            className="absolute bottom-3 right-3 bg-card/95 hover:bg-card border-0 shadow-md rounded-full h-11 w-11 backdrop-blur-sm transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              setShowImageZoom(true);
            }}
          >
            <ZoomIn className="h-5 w-5 text-foreground" />
          </Button>
        </div>

        {/* Action Bar */}
        <div className="flex items-center gap-2 px-3 pt-3 pb-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full shrink-0"
            onClick={toggleLike}
            aria-label={isLiked ? "Fjern like" : "Lik"}
          >
            <Heart
              className={`h-6 w-6 transition-all ${isLiked ? "text-destructive scale-110" : ""}`}
              fill={isLiked ? "currentColor" : "none"}
            />
          </Button>
          <div className="flex-shrink-0">
            <LikesDisplay likes={likes} followerIds={followerIds} totalLikes={likesCount} />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full shrink-0 ml-auto"
            onClick={toggleSave}
            aria-label={isSaved ? "Fjern fra lagret" : "Lagre"}
          >
            <Bookmark className="h-6 w-6 transition-all" fill={isSaved ? "currentColor" : "none"} />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 px-3 pb-3">
          {Number(listing.price) > 0 && listing.user_id !== user?.id ? (
            <Button variant="outline" className="h-11 gap-2 border-primary text-primary" onClick={(e) => { e.stopPropagation(); if (!user) { requireLogin("Logg inn for å kjøpe", "Logg inn eller lag en konto for å kjøpe leker."); return; } setShowBuy(true); }}>
              <ShoppingCart className="h-5 w-5" />
              Legg i kurv
            </Button>
          ) : (
            <Button variant="outline" className="h-12 gap-2 rounded-full border-2 font-bold" onClick={handleChatClick}>
              <MessageCircle className="h-5 w-5" />
              Spør eieren
            </Button>
          )}
          <Button
            className="h-12 gap-2 rounded-full text-base font-extrabold"
            onClick={(e) => {
              e.stopPropagation();
              handleSwapClick();
            }}
          >
            <ArrowLeftRight className="h-5 w-5" />
            Bytt!
          </Button>
        </div>

        {/* Content */}
        <div className="px-3 pb-3 space-y-2">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleCardClick}>
            <h3 className="font-bold text-base text-foreground">{listing.title}</h3>
            {getListingTypeBadge()}
          </div>
          
          {description && (
            <p 
              className="text-sm text-foreground cursor-pointer"
              onClick={handleCardClick}
            >
              {displayDescription}
              {shouldTruncate && !showFullDescription && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFullDescription(true);
                  }}
                  className="text-muted-foreground ml-1 font-medium hover:text-foreground"
                >
                  se mer
                </button>
              )}
             </p>
           )}
        </div>
      </div>

      {/* Image Zoom Dialog */}
      <Dialog open={showImageZoom} onOpenChange={setShowImageZoom}>
        <DialogContent className="max-w-4xl w-full p-0 bg-black/95">
          <ZoomableImage
            src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'}
            alt={`${listing.title} - zoomed`}
          />
        </DialogContent>
      </Dialog>

      {/* Swap Offer Wizard */}
      {listing && (
        <SwapOfferWizard
          open={showOfferDialog}
          onOpenChange={setShowOfferDialog}
          targetListingId={listing.id}
          sellerId={listing.user_id}
          listingTitle={listing.title}
        />
      )}

      {showBuy && <BuyWizard open={showBuy} onOpenChange={setShowBuy} listing={listing} />}

      {/* Chat Dialog */}
      <ChatDialog
        open={chatDialogOpen}
        onOpenChange={setChatDialogOpen}
        listingId={listing.id}
        sellerId={listing.user_id}
        listingTitle={listing.title}
        listingImage={listing.images?.[0]}
      />

      {/* Public Profile Dialog */}
      <PublicProfileDialog
        open={showProfileDialog}
        onOpenChange={setShowProfileDialog}
        userId={listing.user_id}
      />

      {/* Save to Folder Dialog */}
      <SaveToFolderDialog
        open={showFolderDialog}
        onOpenChange={setShowFolderDialog}
        listingId={listing.id}
      />
    </>
  );
};

export default ToyFeedCard;
