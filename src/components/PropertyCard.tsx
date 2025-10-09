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
    <Card className="overflow-hidden group cursor-pointer border-none rounded-xl">
      <CardContent className="p-0">
        <div className="relative aspect-[3/4] overflow-hidden rounded-t-xl">
          <img
            src={image}
            alt={title}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-full text-sm font-medium">
            {type === "swap" ? `${points} Points` : type === "sell" ? `$${price}` : "Free"}
          </div>
        </div>
        <div className="p-4">
          <h3 className="text-lg font-medium text-estate-800">{title}</h3>
          <div className="flex items-center mt-2 text-estate-500">
            <MapPin className="w-4 h-4 mr-1" />
            <span className="text-sm">{location}</span>
          </div>
          <div className="flex items-center mt-2 text-estate-500">
            <Gift className="w-4 h-4 mr-1" />
            <span className="text-sm">Condition: {condition}</span>
          </div>
          <Button 
            onClick={onInteraction}
            className="w-full mt-4 flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            {type === "swap" ? "Propose Swap" : type === "sell" ? "Buy Now" : "Request Item"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ToyCard;