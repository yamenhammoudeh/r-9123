import { MapPin, Gift } from "lucide-react";
import { Card, CardContent } from "./ui/card";

interface ToyCardProps {
  image: string;
  title: string;
  location: string;
  type: "swap" | "sell" | "giveaway";
  price?: string;
}

const ToyCard = ({ image, title, location, type, price }: ToyCardProps) => {
  return (
    <Card className="overflow-hidden group cursor-pointer border-none">
      <CardContent className="p-0">
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={image}
            alt={title}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-full text-sm font-medium">
            {type === "swap" ? "Swap" : type === "sell" ? `$${price}` : "Giveaway"}
          </div>
        </div>
        <div className="pt-4">
          <h3 className="text-lg font-medium text-estate-800">{title}</h3>
          <div className="flex items-center mt-2 text-estate-500">
            <MapPin className="w-4 h-4 mr-1" />
            <span className="text-sm">{location}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ToyCard;