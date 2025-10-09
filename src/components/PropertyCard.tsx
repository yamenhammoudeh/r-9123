import { MapPin, Gift, MessageSquare } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";

interface ToyCardProps {
  image: string;
  title: string;
  location: string;
  type: "swap" | "sell" | "giveaway";
  price?: string;
  points?: number;
  condition: string;
  onInteraction: () => void;
}

const ToyCard = ({ 
  image, 
  title, 
  location, 
  type, 
  price, 
  points, 
  condition,
  onInteraction 
}: ToyCardProps) => {
  return (
    <Card className="overflow-hidden group cursor-pointer border-none rounded-md">
      <CardContent className="p-2">
        <div className="relative aspect-square overflow-hidden rounded-sm mb-1.5">
          <img
            src={image}
            alt={title}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-2 right-2 bg-white px-2 py-0.5 rounded-full text-xs font-medium">
            {type === "swap" ? `${points} Points` : type === "sell" ? `$${price}` : "Free"}
          </div>
        </div>
        <div className="px-1">
          <h3 className="font-bold text-gray-800 text-xs mb-0.5 line-clamp-1">{title}</h3>
          <div className="flex items-center text-gray-500">
            <MapPin className="w-3 h-3 mr-0.5" />
            <span className="text-[10px] line-clamp-1">{location}</span>
          </div>
          <div className="flex items-center text-gray-500 mt-0.5">
            <Gift className="w-3 h-3 mr-0.5" />
            <span className="text-[10px]">{condition}</span>
          </div>
          <Button 
            onClick={onInteraction}
            className="w-full mt-2 flex items-center justify-center gap-1 text-xs h-7"
          >
            <MessageSquare className="w-3 h-3" />
            {type === "swap" ? "Propose Swap" : type === "sell" ? "Buy Now" : "Request Item"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ToyCard;