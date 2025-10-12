import { BadgeCheck } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface VerifiedBadgeProps {
  verified?: boolean;
  size?: "sm" | "md" | "lg";
}

export const VerifiedBadge = ({ verified, size = "md" }: VerifiedBadgeProps) => {
  if (!verified) return null;

  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6"
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <BadgeCheck 
            className={`${sizeClasses[size]} text-blue-500 fill-blue-500`}
            aria-label="Verifisert bruker"
          />
        </TooltipTrigger>
        <TooltipContent>
          <p>Telefonnummer verifisert</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
