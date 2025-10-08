import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface MakeOfferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listingId: string;
  sellerId: string;
  listingTitle: string;
}

const MakeOfferDialog = ({
  open,
  onOpenChange,
  listingId,
  sellerId,
  listingTitle
}: MakeOfferDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [offerType, setOfferType] = useState<'coins' | 'swap'>('coins');
  const [coinAmount, setCoinAmount] = useState("");
  const [selectedListingId, setSelectedListingId] = useState("");
  const [message, setMessage] = useState("");

  const { data: myListings } = useQuery({
    queryKey: ['my-listings-for-swap', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', user!.id)
        .eq('status', 'active');

      if (error) throw error;
      return data;
    },
    enabled: !!user && open && offerType === 'swap'
  });

  const createOfferMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");

      const offerData: any = {
        listing_id: listingId,
        from_user_id: user.id,
        to_user_id: sellerId,
        offer_type: offerType,
        message: message
      };

      if (offerType === 'coins') {
        if (!coinAmount || parseInt(coinAmount) <= 0) {
          throw new Error("Ugyldig mynter");
        }
        offerData.coin_amount = parseInt(coinAmount);
      } else {
        if (!selectedListingId) {
          throw new Error("Velg en leke å bytte");
        }
        offerData.swap_listing_id = selectedListingId;
      }

      const { error } = await supabase
        .from('offers')
        .insert(offerData);

      if (error) throw error;

      // Create notification for seller
      await supabase
        .from('notifications')
        .insert({
          user_id: sellerId,
          type: 'offer_received',
          title: 'Nytt tilbud!',
          message: `Du har mottatt et tilbud på "${listingTitle}"`,
          link_url: `/listing/${listingId}`
        });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      toast({
        title: "Tilbud sendt!",
        description: "Selgeren vil bli varslet om ditt tilbud"
      });
      onOpenChange(false);
      setCoinAmount("");
      setSelectedListingId("");
      setMessage("");
    },
    onError: (error: any) => {
      toast({
        title: "Feil",
        description: error.message || "Kunne ikke sende tilbud",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOfferMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Gi tilbud</DialogTitle>
            <DialogDescription>
              Send et tilbud på "{listingTitle}"
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Tabs value={offerType} onValueChange={(v) => setOfferType(v as 'coins' | 'swap')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="coins">Mynter</TabsTrigger>
                <TabsTrigger value="swap">Bytte leke</TabsTrigger>
              </TabsList>

              <TabsContent value="coins" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="coin-amount">Antall mynter</Label>
                  <Input
                    id="coin-amount"
                    type="number"
                    min="1"
                    value={coinAmount}
                    onChange={(e) => setCoinAmount(e.target.value)}
                    placeholder="Hvor mange mynter vil du tilby?"
                    required={offerType === 'coins'}
                  />
                </div>
              </TabsContent>

              <TabsContent value="swap" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="swap-listing">Velg din leke</Label>
                  <select
                    id="swap-listing"
                    className="w-full px-3 py-2 border rounded-md"
                    value={selectedListingId}
                    onChange={(e) => setSelectedListingId(e.target.value)}
                    required={offerType === 'swap'}
                  >
                    <option value="">Velg leke...</option>
                    {myListings?.map((listing) => (
                      <option key={listing.id} value={listing.id}>
                        {listing.title}
                      </option>
                    ))}
                  </select>
                  {myListings && myListings.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Du har ingen aktive annonser å bytte med
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="space-y-2">
              <Label htmlFor="message">Melding (valgfritt)</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Legg til en melding til selgeren..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Avbryt
            </Button>
            <Button type="submit" disabled={createOfferMutation.isPending}>
              {createOfferMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send tilbud
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default MakeOfferDialog;
