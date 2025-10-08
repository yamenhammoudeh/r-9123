import { useTranslation } from "react-i18next";

interface ToyCardProps {
  listing: any;
  onClick?: () => void;
}

const ToyCard = ({ listing, onClick }: ToyCardProps) => {
  const { t } = useTranslation();

  return (
    <div 
      className="rounded-2xl bg-white p-4 shadow-md cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
      onClick={onClick}
    >
      <div className="relative aspect-square mb-3 rounded-2xl overflow-hidden bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50">
        <img
          src={listing.images?.[0] || listing.image || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
          alt={listing.title}
          className="object-contain w-full h-full"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400';
          }}
        />
      </div>
      <h3 className="font-bold text-gray-800 text-base mb-1 line-clamp-1">{listing.title}</h3>
      <p className="text-sm text-gray-500 line-clamp-1">
        {listing.description || listing.location}
      </p>
    </div>
  );
};

export default ToyCard;
