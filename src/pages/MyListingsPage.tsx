import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Edit, Trash2, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState } from "react";

const MyListingsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: listings, isLoading } = useQuery({
    queryKey: ['my-listings', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('listings')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast({
        title: "Slettet!",
        description: "Annonsen er slettet",
      });
      setDeleteId(null);
    },
    onError: () => {
      toast({
        title: "Feil",
        description: "Kunne ikke slette annonse",
        variant: "destructive"
      });
    }
  });

  const activeListings = listings?.filter(l => l.status === 'active') || [];
  const pendingListings = listings?.filter(l => l.status === 'pending') || [];
  const archivedListings = listings?.filter(l => l.status === 'archived' || l.status === 'sold') || [];

  const ListingCard = ({ listing }: { listing: any }) => (
    <Card>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {listing.images && listing.images[0] && (
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="w-24 h-24 object-cover rounded flex-shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold mb-1">{listing.title}</h3>
            <div className="flex gap-2 mb-2 flex-wrap">
              <Badge variant={listing.status === 'active' ? 'default' : 'secondary'}>
                {listing.status === 'active' ? 'Aktiv' : listing.status === 'pending' ? 'Venter' : 'Arkivert'}
              </Badge>
              <Badge variant="outline">
                {listing.listing_type === 'swap' ? 'Bytte' : listing.listing_type === 'sell' ? 'Selges' : 'Gis bort'}
              </Badge>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button size="sm" variant="outline" onClick={() => navigate(`/listing/${listing.id}`)} className="w-full sm:w-auto">
                <Eye className="h-4 w-4 mr-1" />
                Se
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate(`/listing/${listing.id}/edit`)} className="w-full sm:w-auto">
                <Edit className="h-4 w-4 mr-1" />
                Rediger
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setDeleteId(listing.id)} className="w-full sm:w-auto">
                <Trash2 className="h-4 w-4 mr-1" />
                Slett
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Mine annonser</h1>
        </div>
      </div>

      <div className="container py-6">
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active">Aktive ({activeListings.length})</TabsTrigger>
            <TabsTrigger value="pending">Venter ({pendingListings.length})</TabsTrigger>
            <TabsTrigger value="archived">Arkiv ({archivedListings.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="active" className="space-y-4 mt-4">
            {activeListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen aktive annonser</p>
            ) : (
              activeListings.map(listing => <ListingCard key={listing.id} listing={listing} />)
            )}
          </TabsContent>
          
          <TabsContent value="pending" className="space-y-4 mt-4">
            {pendingListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen ventende annonser</p>
            ) : (
              pendingListings.map(listing => <ListingCard key={listing.id} listing={listing} />)
            )}
          </TabsContent>
          
          <TabsContent value="archived" className="space-y-4 mt-4">
            {archivedListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen arkiverte annonser</p>
            ) : (
              archivedListings.map(listing => <ListingCard key={listing.id} listing={listing} />)
            )}
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Er du sikker?</AlertDialogTitle>
            <AlertDialogDescription>
              Dette vil permanent slette annonsen. Handlingen kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)}>
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MyListingsPage;
