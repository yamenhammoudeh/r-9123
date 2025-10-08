import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Package, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface ParentChildCardProps {
  childId: string;
  childName: string;
  childAvatar?: string;
  activeListings: number;
  pendingListings: number;
}

const ParentChildCard = ({
  childId,
  childName,
  childAvatar,
  activeListings,
  pendingListings
}: ParentChildCardProps) => {
  const navigate = useNavigate();

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={childAvatar} />
            <AvatarFallback>{childName.charAt(0)}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-2">{childName}</h3>
            <div className="flex gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Package className="h-4 w-4" />
                <span>{activeListings} aktive</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{pendingListings} ventende</span>
              </div>
            </div>
          </div>
          
          <Button 
            variant="outline"
            onClick={() => navigate('/parent-dashboard')}
          >
            Se oversikt
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ParentChildCard;
