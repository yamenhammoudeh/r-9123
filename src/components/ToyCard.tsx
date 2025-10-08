import { MapPin, Coins } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { useTranslation } from "react-i18next";

interface ToyCardProps {
  listing: any;
  onClick?: () => void;
}

const ToyCard = ({ listing, onClick }: ToyCardProps) => {
  const { t } = useTranslation();
  
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      leker: "bg-blue-100 text-blue-700",
      kort: "bg-purple-100 text-purple-700",
      brettspill: "bg-green-100 text-green-700",
      puslespill: "bg-yellow-100 text-yellow-700",
      bøker: "bg-pink-100 text-pink-700",
      dukker: "bg-red-100 text-red-700",
      biler: "bg-orange-100 text-orange-700",
    };
    return colors[category] || "bg-gray-100 text-gray-700";
  };

  return (
    <Card 
      className="overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border-none"
      onClick={onClick}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        <img
          src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
          alt={listing.title}
          className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400';
          }}
        />
        <div className="absolute top-3 right-3 flex gap-2">
          <Badge className={getCategoryColor(listing.category)}>
            {listing.category}
          </Badge>
        </div>
        {listing.price !== null && listing.price !== undefined ? (
          <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-md flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-yellow-600" />
            <span className="font-bold text-sm">{listing.price} kr</span>
          </div>
        ) : listing.listing_type === 'swap' ? (
          <div className="absolute bottom-3 right-3 bg-green-500 text-white px-3 py-1.5 rounded-full shadow-md">
            <span className="font-bold text-sm">{t("swap")}</span>
          </div>
        ) : listing.listing_type === 'giveaway' ? (
          <div className="absolute bottom-3 right-3 bg-blue-500 text-white px-3 py-1.5 rounded-full shadow-md">
            <span className="font-bold text-sm">Gis bort</span>
          </div>
        ) : null}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-base mb-2 line-clamp-1">{listing.title}</h3>
        <div className="flex items-center text-muted-foreground text-sm mb-1">
          <MapPin className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
          <span className="line-clamp-1">{listing.location}</span>
        </div>
        {listing.distance && (
          <p className="text-xs text-muted-foreground">{listing.distance}</p>
        )}
      </div>
    </Card>
  );
};

export default ToyCard;
