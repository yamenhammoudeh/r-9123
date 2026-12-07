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
          Gratis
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
      <article className="overflow-hidden rounded-[16px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06),0_8px_20px_-8px_rgba(16,24,48,0.12)] ring-1 ring-black/[0.05]">
        {/* Owner */}
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <button
            type="button"
            className="flex min-w-0 items-center gap-2 rounded-[10px] py-1 pr-2 text-left"
            onClick={(e) => {
              e.stopPropagation();
              setShowProfileDialog(true);
            }}
          >
            <Avatar className="h-8 w-8 ring-1 ring-black/[0.06]">
              <AvatarImage src={listing.profiles?.avatar_url || ""} />
              <AvatarFallback className="bg-[hsl(var(--sky-soft))] text-xs font-semibold">{sellerInitial}</AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">{sellerName}</span>
              {(calculateDistance() || timeAgo) && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {calculateDistance() && <><MapPin className="h-3 w-3" />{calculateDistance()}<span aria-hidden="true">·</span></>}
                  {timeAgo}
                </span>
              )}
            </span>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-[10px] text-muted-foreground" aria-label="Flere valg">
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

        {/* Photo with the price tag */}
        <div className="relative aspect-square cursor-pointer overflow-hidden bg-muted" onClick={handleCardClick}>
          <img
            src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'}
            alt={listing.title}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800';
            }}
          />

          {listing.price && listing.price > 0 && (
            <VintagePriceTag price={listing.price} position="top-left" />
          )}

          {listing.listing_type === 'giveaway' && (!listing.price || listing.price === 0) && (
            <span className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-[8px] bg-white px-2.5 py-1 text-sm font-bold text-foreground shadow-[0_2px_6px_rgba(0,0,0,0.18)]">
              <Gift className="h-4 w-4 text-[hsl(var(--accent-foreground))]" /> Gratis
            </span>
          )}

          {listing.listing_type === 'swap' && (
            <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-[8px] bg-white/95 px-2.5 py-1 text-xs font-bold text-foreground shadow-[0_2px_6px_rgba(0,0,0,0.15)]">
              <ArrowLeftRight className="h-3.5 w-3.5" /> Til bytte
            </span>
          )}

          <button
            type="button"
            aria-label="Se bildet større"
            className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-foreground shadow-[0_2px_6px_rgba(0,0,0,0.15)] transition-colors hover:bg-white"
            onClick={(e) => {
              e.stopPropagation();
              setShowImageZoom(true);
            }}
          >
            <ZoomIn className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Title and text */}
        <div className="space-y-1 px-4 pt-3">
          <div className="flex cursor-pointer items-start justify-between gap-2" onClick={handleCardClick}>
            <h3 className="line-clamp-2 text-[17px] font-bold leading-snug text-foreground">{listing.title}</h3>

          </div>
          {description && (
            <p className="cursor-pointer text-sm leading-relaxed text-muted-foreground" onClick={handleCardClick}>
              {displayDescription}
              {shouldTruncate && !showFullDescription && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFullDescription(true);
                  }}
                  className="ml-1 font-semibold text-foreground"
                >
                  se mer
                </button>
              )}
            </p>
          )}
        </div>

        {/* Likes and save */}
        <div className="flex items-center gap-1 px-2 pt-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 shrink-0 rounded-[10px]"
            onClick={toggleLike}
            aria-label={isLiked ? "Fjern like" : "Lik"}
          >
            <Heart className={`h-[22px] w-[22px] transition-colors ${isLiked ? "text-destructive" : ""}`} fill={isLiked ? "currentColor" : "none"} />
          </Button>
          <div className="min-w-0 flex-shrink">
            <LikesDisplay likes={likes} followerIds={followerIds} totalLikes={likesCount} />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto h-10 w-10 shrink-0 rounded-[10px]"
            onClick={toggleSave}
            aria-label={isSaved ? "Fjern fra lagret" : "Lagre"}
          >
            <Bookmark className="h-[22px] w-[22px]" fill={isSaved ? "currentColor" : "none"} />
          </Button>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 px-3 pb-3 pt-1">
          {Number(listing.price) > 0 && listing.user_id !== user?.id ? (
            <Button variant="outline" className="h-12 gap-2 rounded-[12px] border font-bold" onClick={(e) => { e.stopPropagation(); if (!user) { requireLogin("Logg inn for å kjøpe", "Logg inn eller lag en konto for å kjøpe leker."); return; } setShowBuy(true); }}>
              <ShoppingCart className="h-[18px] w-[18px]" />
              Kjøp
            </Button>
          ) : (
            <Button variant="outline" className="h-12 gap-2 rounded-[12px] border font-bold" onClick={handleChatClick}>
              <MessageCircle className="h-[18px] w-[18px]" />
              Spør eieren
            </Button>
          )}
          <Button
            className="h-12 gap-2 rounded-[12px] text-base font-extrabold shadow-none"
            onClick={(e) => {
              e.stopPropagation();
              handleSwapClick();
            }}
          >
            <ArrowLeftRight className="h-[18px] w-[18px]" />
            Bytt
          </Button>
        </div>
      </article>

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
