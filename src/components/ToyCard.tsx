import { useTranslation } from "react-i18next";
import { playRetroClickSound } from "@/lib/soundEffects";

interface ToyCardProps {
  listing: any;
  onClick?: () => void;
  showPrice?: boolean;
}

const ToyCard = ({ listing, onClick, showPrice = false }: ToyCardProps) => {
  const { t } = useTranslation();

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
    <div 
      className="rounded-md bg-white p-2 shadow-md cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
      onClick={handleClick}
    >
      <div className="relative aspect-square mb-1.5 rounded-sm overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
        <img
          src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
          alt={listing.title}
          className="object-cover w-full h-full"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400';
          }}
        />
      </div>
      <h3 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1">{listing.title}</h3>
      {getPriceDisplay()}
      <p className="text-[10px] text-gray-500 line-clamp-1">
        {listing.location || listing.profiles?.location || listing.description}
      </p>
    </div>
  );
};

export default ToyCard;
