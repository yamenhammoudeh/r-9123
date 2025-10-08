import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, Calendar, Clock, MapPin } from "lucide-react";

interface PendingApprovalCardProps {
  type: 'offer' | 'meeting';
  title: string;
  childName: string;
  details?: {
    location?: string;
    date?: string;
    time?: string;
  };
  onApprove: () => void;
  onReject: () => void;
  isLoading?: boolean;
}

const PendingApprovalCard = ({
  type,
  title,
  childName,
  details,
  onApprove,
  onReject,
  isLoading
}: PendingApprovalCardProps) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Badge variant="outline" className="mb-2">
              {type === 'offer' ? 'Tilbud' : 'Møte'}
            </Badge>
            <CardTitle className="text-lg">{title}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Fra: {childName}
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {type === 'meeting' && details && (
          <div className="space-y-2 text-sm">
            {details.location && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{details.location}</span>
              </div>
            )}
            {details.date && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{details.date}</span>
              </div>
            )}
            {details.time && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>{details.time}</span>
              </div>
            )}
          </div>
        )}
        
        <div className="flex gap-2">
          <Button
            onClick={onApprove}
            disabled={isLoading}
            className="flex-1"
          >
            <Check className="h-4 w-4 mr-2" />
            Godkjenn
          </Button>
          <Button
            variant="destructive"
            onClick={onReject}
            disabled={isLoading}
            className="flex-1"
          >
            <X className="h-4 w-4 mr-2" />
            Avvis
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PendingApprovalCard;
