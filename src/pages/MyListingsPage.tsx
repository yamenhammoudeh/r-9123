import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Edit, Trash2, Archive, ShoppingBag, LayoutGrid, SquareStack, Rocket, Sparkles, PartyPopper, MoreVertical, User, Users } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import ToyCard from "@/components/ToyCard";
import ToyFeedCard from "@/components/ToyFeedCard";
import { useUserLocation } from "@/hooks/useUserLocation";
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
  const { location: userLocation } = useUserLocation();
  const [view, setView] = useState<'grid' | 'feed'>(() => {
    return (localStorage.getItem('my-listings-view') as 'grid' | 'feed') || 'grid';
  });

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

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('listings')
        .update({ status })
        .eq('id', id)
        .eq('user_id', user!.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      toast({
        title: "Oppdatert!",
        description: "Status er endret",
      });
    },
    onError: () => {
      toast({
        title: "Feil",
        description: "Kunne ikke oppdatere status",
        variant: "destructive"
      });
    }
  });

  const activeListings = listings?.filter(l => l.status === 'active') || [];
  const pendingListings = listings?.filter(l => l.status === 'pending') || [];
  const soldListings = listings?.filter(l => l.status === 'sold' || l.status === 'swapped') || [];
  const inactiveListings = listings?.filter(l => l.status === 'inactive') || [];

  const toggleView = () => {
    const newView = view === 'grid' ? 'feed' : 'grid';
    setView(newView);
    localStorage.setItem('my-listings-view', newView);
  };

  const ActionButtons = ({ listing }: { listing: any }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        <Button 
          size="sm" 
          variant="outline" 
          className="absolute top-2 right-2 h-8 w-8 rounded-full p-0 bg-white/95 backdrop-blur-sm shadow-md hover:bg-white border-none"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {listing.status === 'active' && (
          <>
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(`/listing/${listing.id}/edit`); }}>
              <Edit className="h-4 w-4 mr-2" />
              Rediger
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateStatusMutation.mutate({ id: listing.id, status: 'sold' }); }}>
              <ShoppingBag className="h-4 w-4 mr-2" />
              Marker som solgt
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateStatusMutation.mutate({ id: listing.id, status: 'inactive' }); }}>
              <Archive className="h-4 w-4 mr-2" />
              Deaktiver
            </DropdownMenuItem>
          </>
        )}
        {(listing.status === 'inactive' || listing.status === 'sold' || listing.status === 'swapped') && (
          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); updateStatusMutation.mutate({ id: listing.id, status: 'active' }); }}>
            <Rocket className="h-4 w-4 mr-2" />
            Aktiver igjen
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={(e) => { e.stopPropagation(); setDeleteId(listing.id); }}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Slett
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const ListingCardWithActions = ({ listing }: { listing: any }) => (
    <div className="space-y-2">
      {view === 'grid' ? (
        <div className="relative">
          <ToyCard
            listing={listing}
            onClick={() => navigate(`/listing/${listing.id}`)}
            showPrice={true}
            userLocation={userLocation}
          />
          <Badge 
            variant={listing.status === 'active' ? 'default' : 'secondary'} 
            className="absolute top-2 left-2 text-[10px] shadow-md"
          >
            {listing.status === 'active' ? 'Aktiv' : 
             listing.status === 'pending' ? 'Venter' : 
             listing.status === 'sold' ? 'Solgt' :
             listing.status === 'swapped' ? 'Byttet' :
             listing.status === 'inactive' ? 'Inaktiv' : 'Ukjent'}
          </Badge>
          <ActionButtons listing={listing} />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="relative">
              <ToyFeedCard
                listing={listing}
                onClick={() => navigate(`/listing/${listing.id}`)}
                userLocation={userLocation}
              />
              <Badge 
                variant={listing.status === 'active' ? 'default' : 'secondary'} 
                className="absolute top-2 left-2 text-xs shadow-md"
              >
                {listing.status === 'active' ? 'Aktiv' : 
                 listing.status === 'pending' ? 'Venter' : 
                 listing.status === 'sold' ? 'Solgt' :
                 listing.status === 'swapped' ? 'Byttet' :
                 listing.status === 'inactive' ? 'Inaktiv' : 'Ukjent'}
              </Badge>
              <ActionButtons listing={listing} />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  // If not logged in, show fun message for kids
  if (!user) {
    return (
      <div className="h-screen overflow-hidden bg-gradient-to-b from-primary/5 via-background to-accent/5 flex items-center justify-center p-4">
        <div className="max-w-md text-center space-y-3">
          <div className="relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles className="w-20 h-20 text-primary/20 animate-pulse" />
            </div>
            <Rocket className="w-16 h-16 mx-auto text-primary relative z-10 animate-bounce" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-foreground flex items-center justify-center gap-1.5">
              <PartyPopper className="w-6 h-6 text-accent" />
              Hei der! 👋
              <PartyPopper className="w-6 h-6 text-accent" />
            </h1>
            <p className="text-base text-muted-foreground leading-snug">
              Oi oi! 🎮 For å se lekene dine må du først{" "}
              <span className="font-bold text-primary">logge inn</span>! 🌟
            </p>
            <p className="text-sm text-muted-foreground">
              Det er <span className="font-bold text-accent">superkjapt</span> og{" "}
              <span className="font-bold text-accent">megagøy</span>! 🚀✨
            </p>
          </div>

          <Button 
            onClick={() => navigate('/auth')}
            size="default"
            className="text-base px-6 py-4 shadow-lg mt-2"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Logg inn nå! 🎉
          </Button>

          <p className="text-xs text-muted-foreground/60 mt-2">
            Har du ikke konto? Ingen stress! 😎<br />
            Du kan lage en på <span className="font-semibold">5 sekunder!</span> ⚡
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <div className="flex items-center gap-3">
            <h1 className="font-semibold">Mine annonser</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button 
              className="text-accent group relative"
              onClick={toggleView}
            >
              {view === 'grid' ? (
                <SquareStack 
                  className="w-6 h-6 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" 
                  strokeWidth={2} 
                />
              ) : (
                <LayoutGrid 
                  className="w-6 h-6 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" 
                  strokeWidth={2} 
                />
              )}
            </button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/friends')}
              className="rounded-full"
            >
              <Users className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/profile')}
              className="rounded-full"
            >
              <User className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="container py-6">
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-4 h-auto">
            <TabsTrigger value="active" className="text-xs sm:text-sm py-2 px-2">
              Aktive ({activeListings.length})
            </TabsTrigger>
            <TabsTrigger value="pending" className="text-xs sm:text-sm py-2 px-2">
              Venter ({pendingListings.length})
            </TabsTrigger>
            <TabsTrigger value="sold" className="text-xs sm:text-sm py-2 px-2">
              Solgt ({soldListings.length})
            </TabsTrigger>
            <TabsTrigger value="inactive" className="text-xs sm:text-sm py-2 px-2">
              Inaktive ({inactiveListings.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="active" className="mt-4">
            {activeListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen aktive annonser</p>
            ) : (
              <div className={view === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4' : 'space-y-4'}>
                {activeListings.map(listing => <ListingCardWithActions key={listing.id} listing={listing} />)}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="pending" className="mt-4">
            {pendingListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen ventende annonser</p>
            ) : (
              <div className={view === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4' : 'space-y-4'}>
                {pendingListings.map(listing => <ListingCardWithActions key={listing.id} listing={listing} />)}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="sold" className="mt-4">
            {soldListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen solgte/byttede annonser</p>
            ) : (
              <div className={view === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4' : 'space-y-4'}>
                {soldListings.map(listing => <ListingCardWithActions key={listing.id} listing={listing} />)}
              </div>
            )}
          </TabsContent>

          <TabsContent value="inactive" className="mt-4">
            {inactiveListings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">Ingen inaktive annonser</p>
            ) : (
              <div className={view === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4' : 'space-y-4'}>
                {inactiveListings.map(listing => <ListingCardWithActions key={listing.id} listing={listing} />)}
              </div>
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
