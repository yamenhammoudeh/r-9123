import { useState } from "react";
import { useTranslation } from "react-i18next";
import { playRetroClickSound } from "@/lib/soundEffects";
import { MapPin, Coins, ZoomIn, ArrowLeftRight } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ToyCardProps {
  listing: any;
  onClick?: () => void;
  showPrice?: boolean;
  userLocation?: { lat: number; lng: number } | null;
}

const ToyCard = ({ listing, onClick, showPrice = false, userLocation }: ToyCardProps) => {
  const { t } = useTranslation();
  const [showImageZoom, setShowImageZoom] = useState(false);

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
      return <p className="text-xs text-primary font-bold">${listing.price}</p>;
    }
    if (listing.listing_type === 'swap') {
      return <p className="text-xs text-primary font-bold">Bytte</p>;
    }
    if (listing.listing_type === 'giveaway') {
      return <p className="text-xs text-primary font-bold">Gratis</p>;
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
        className="rounded-md bg-white shadow-md cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 overflow-hidden"
        onClick={handleClick}
      >
        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50 group">
          <img
            src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
            alt={listing.title}
            className="object-cover w-full h-full"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400';
            }}
          />
          
          {/* Til bytte Button - Top Right */}
          <Button
            className="absolute top-2 right-2 bg-yellow-400 hover:bg-yellow-500 text-black font-bold rounded-full px-3 py-1 h-auto text-xs shadow-lg"
            onClick={(e) => {
              e.stopPropagation();
              // TODO: Open swap wizard for this product
              console.log('Swap clicked for:', listing.id);
            }}
          >
            <ArrowLeftRight className="h-3 w-3 mr-1" />
            Til bytte
          </Button>

          {/* Zoom Button - Bottom Right */}
          <Button
            variant="outline"
            size="icon"
            className="absolute bottom-2 right-2 bg-white/95 hover:bg-white border-2 border-gray-300 shadow-xl rounded-full h-8 w-8 backdrop-blur-sm transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              setShowImageZoom(true);
            }}
          >
            <ZoomIn className="h-4 w-4 text-gray-800" />
          </Button>
        </div>
        <div className="p-2">
          <h3 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1 cursor-pointer" onClick={handleClick}>{listing.title}</h3>
          {getPriceDisplay()}
          <div className="flex items-center justify-between text-[10px] text-gray-500 mt-1">
            {/* Distance */}
            {calculateDistance() && (
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>{calculateDistance()}</span>
              </div>
            )}
            
            {/* Coin Value */}
            {listing.price && (
              <div className="flex items-center gap-1 text-amber-600 font-semibold">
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
          <div className="relative w-full h-[80vh] flex items-center justify-center">
            <img
              src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
              alt={`${listing.title} - zoomed`}
              className="max-w-full max-h-full object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ToyCard;
