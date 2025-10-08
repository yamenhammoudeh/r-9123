import { MapPin, Coins } from "lucide-react";

interface CoinDisplayProps {
  amount: number;
  className?: string;
}

export const CoinDisplay = ({ amount, className = "" }: CoinDisplayProps) => {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <Coins className="w-4 h-4 text-yellow-600" />
      <span className="font-bold text-sm">{amount}</span>
    </div>
  );
};

interface LocationDisplayProps {
  location: string;
  distance?: string;
  className?: string;
}

export const LocationDisplay = ({ location, distance, className = "" }: LocationDisplayProps) => {
  return (
    <div className={className}>
      <div className="flex items-center text-muted-foreground text-sm mb-1">
        <MapPin className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
        <span className="line-clamp-1">{location}</span>
      </div>
      {distance && (
        <p className="text-xs text-muted-foreground">{distance}</p>
      )}
    </div>
  );
};

interface ConditionBadgeProps {
  condition: string;
  className?: string;
}

export const ConditionBadge = ({ condition, className = "" }: ConditionBadgeProps) => {
  const getEmoji = (cond: string) => {
    const emojiMap: Record<string, string> = {
      "som ny": "🌟",
      "veldig god": "😊",
      "god": "👍",
      "ok": "👌",
    };
    return emojiMap[cond.toLowerCase()] || "👍";
  };

  return (
    <span className={`text-sm ${className}`}>
      {getEmoji(condition)} {condition}
    </span>
  );
};
