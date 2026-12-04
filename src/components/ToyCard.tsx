import { useState } from "react";
import { useTranslation } from "react-i18next";
import { playRetroClickSound } from "@/lib/soundEffects";
import { MapPin, Coins, ZoomIn, ArrowLeftRight } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ZoomableImage } from "@/components/ZoomableImage";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/contexts/CurrencyContext";

interface ToyCardProps {
  listing: any;
  onClick?: () => void;
  showPrice?: boolean;
  userLocation?: { lat: number; lng: number } | null;
}

const ToyCard = ({ listing, onClick, showPrice = false, userLocation }: ToyCardProps) => {
  const { t } = useTranslation();
  const [showImageZoom, setShowImageZoom] = useState(false);
  const { currentCurrency, formatPrice } = useCurrency();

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
      return `${Math.round(distance * 1000)}m`;
    }
    return `${Math.round(distance)}km`;
  };

  const getPriceDisplay = () => {
    if (!showPrice) return null;
    
    if (listing.listing_type === 'sell' && listing.price) {
      return (
        <p className="text-sm text-primary font-bold flex items-center gap-1">
          {currentCurrency?.code === 'coins' && <Coins className="w-3 h-3" />}
          {formatPrice(Number(listing.price))}
        </p>
      );
    }
    if (listing.listing_type === 'swap') {
      return <p className="text-sm text-primary font-bold">Bytte</p>;
    }
    if (listing.listing_type === 'giveaway') {
      return <p className="text-sm text-primary font-bold">Gratis</p>;
    }
    return null;
  };

  const handleClick = () => {
    playRetroClickSound({
      listing_type: listing.listing_type,
      price: listing.price
    });
    onClick?.();
  };

  return (
    <>
      <div 
        className="rounded-[20px] bg-card cursor-pointer transition-shadow duration-200 hover:shadow-lg overflow-hidden ring-1 ring-border/70"
        onClick={handleClick}
      >
        <div className="relative aspect-square overflow-hidden bg-muted group">
          <img
            src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
            alt={listing.title}
            className="object-cover w-full h-full"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400';
            }}
          />
          
          {/* Zoom Button - Bottom Right */}
          <Button
            variant="outline"
            size="icon"
            className="absolute bottom-2 right-2 bg-card/95 hover:bg-card border-0 shadow-md rounded-full h-9 w-9 backdrop-blur-sm transition-opacity z-10"
            onClick={(e) => {
              e.stopPropagation();
              setShowImageZoom(true);
            }}
          >
            <ZoomIn className="h-4 w-4 text-foreground" />
          </Button>
        </div>
        <div className="px-3 pt-2.5 pb-3">
          <h3 className="font-bold text-foreground text-sm mb-0.5 line-clamp-1 cursor-pointer" onClick={handleClick}>{listing.title}</h3>
          {getPriceDisplay()}
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
            {/* Distance */}
            {calculateDistance() && (
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>{calculateDistance()}</span>
              </div>
            )}
            
            {/* Coin Value */}
            {currentCurrency?.code === 'coins' && listing.price && (
              <div className="flex items-center gap-1 rounded-full bg-[hsl(var(--sun-soft))] px-2 py-0.5 text-foreground font-bold tabular-nums">
                <Coins className="w-3 h-3" />
                <span>{listing.price}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Image Zoom Dialog */}
      <Dialog open={showImageZoom} onOpenChange={setShowImageZoom}>
        <DialogContent className="max-w-4xl w-full p-0 bg-black/95">
          <ZoomableImage
            src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
            alt={`${listing.title} - zoomed`}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ToyCard;
