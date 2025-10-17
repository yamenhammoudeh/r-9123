import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, X, QrCode } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import ParentChildCard from "@/components/ParentChildCard";
import PendingApprovalCard from "@/components/PendingApprovalCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ParentDashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [rejectionReason, setRejectionReason] = useState<{ [key: string]: string }>({});

  // Get linked children
  const { data: linkedChildren } = useQuery({
    queryKey: ['linked-children', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('parent_child_links')
        .select(`
          *,
          profiles!parent_child_links_child_id_fkey(id, full_name, avatar_url)
        `)
        .eq('parent_id', user!.id)
        .eq('status', 'active');

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Get stats for each child
  const { data: childrenStats } = useQuery({
    queryKey: ['children-stats', linkedChildren],
    queryFn: async () => {
      if (!linkedChildren || linkedChildren.length === 0) return [];
      
      const childIds = linkedChildren.map(link => link.child_id);
      
      const { data: listings } = await supabase
        .from('listings')
        .select('user_id, status')
        .in('user_id', childIds);

      return childIds.map(childId => {
        const childListings = listings?.filter(l => l.user_id === childId) || [];
        return {
          childId,
          activeListings: childListings.filter(l => l.status === 'active').length,
          pendingListings: childListings.filter(l => l.status === 'pending').length
        };
      });
    },
    enabled: !!linkedChildren && linkedChildren.length > 0
  });

  // Get child's pending listings
  const { data: listings, isLoading } = useQuery({
    queryKey: ['parent-dashboard', user?.id],
    queryFn: async () => {
      if (!linkedChildren || linkedChildren.length === 0) return [];
      const childIds = linkedChildren.map(link => link.child_id);

      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          profiles:user_id (full_name)
        `)
        .in('user_id', childIds)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user && !!linkedChildren
  });

  // Get pending offers that need approval
  const { data: pendingOffers } = useQuery({
    queryKey: ['pending-offers', user?.id],
    queryFn: async () => {
      if (!linkedChildren || linkedChildren.length === 0) return [];
      const childIds = linkedChildren.map(link => link.child_id);

      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          listings!offers_listing_id_fkey(title),
          profiles!offers_to_user_id_fkey(full_name)
        `)
        .in('to_user_id', childIds)
        .eq('status', 'accepted')
        .eq('parent_approved', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user && !!linkedChildren
  });

  // Get pending meetings that need approval
  const { data: pendingMeetings } = useQuery({
    queryKey: ['pending-meetings', user?.id],
    queryFn: async () => {
      if (!linkedChildren || linkedChildren.length === 0) return [];
      const childIds = linkedChildren.map(link => link.child_id);

      const { data, error } = await supabase
        .from('exchange_meetings')
        .select(`
          *,
          offers!exchange_meetings_offer_id_fkey(
            to_user_id,
            listings!offers_listing_id_fkey(title)
          )
        `)
        .eq('parent_approved', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Filter to only meetings for our children
      return data?.filter(meeting => 
        childIds.includes(meeting.offers?.to_user_id)
      ) || [];
    },
    enabled: !!user && !!linkedChildren
  });

  const approveMutation = useMutation({
    mutationFn: async (listingId: string) => {
      const { error } = await supabase
        .from('listings')
        .update({ status: 'active' })
        .eq('id', listingId);

      if (error) throw error;

      // Get listing to send notification
      const { data: listing } = await supabase
        .from('listings')
        .select('user_id, title')
        .eq('id', listingId)
        .single();

      if (listing) {
        await supabase.from('notifications').insert({
          user_id: listing.user_id,
          type: 'listing_approved',
          title: 'Annonse godkjent! ✓',
          message: `Din annonse "${listing.title}" er godkjent og publisert`,
          link_url: `/listing/${listingId}`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-dashboard'] });
      toast({
        title: "Godkjent!",
        description: "Annonsen er nå publisert",
      });
    },
  });

  const approveOfferMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ parent_approved: true })
        .eq('id', offerId);

      if (error) throw error;

      const { data: offer } = await supabase
        .from('offers')
        .select('to_user_id, listings!offers_listing_id_fkey(title)')
        .eq('id', offerId)
        .single();

      if (offer) {
        await supabase.from('notifications').insert({
          user_id: offer.to_user_id,
          type: 'offer_approved',
          title: 'Tilbud godkjent! ✓',
          message: `Forelderen din har godkjent tilbudet på "${offer.listings?.title}"`,
          link_url: `/offers/${offerId}`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers'] });
      toast({
        title: "Godkjent!",
        description: "Tilbudet er godkjent",
      });
    },
  });

  const rejectOfferMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'rejected' })
        .eq('id', offerId);

      if (error) throw error;

      const { data: offer } = await supabase
        .from('offers')
        .select('to_user_id, listings!offers_listing_id_fkey(title)')
        .eq('id', offerId)
        .single();

      if (offer) {
        await supabase.from('notifications').insert({
          user_id: offer.to_user_id,
          type: 'offer_rejected',
          title: 'Tilbud avvist',
          message: `Forelderen din har avvist tilbudet på "${offer.listings?.title}"`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers'] });
      toast({
        title: "Avvist",
        description: "Tilbudet er avvist",
      });
    },
  });

  const approveMeetingMutation = useMutation({
    mutationFn: async (meetingId: string) => {
      const { error } = await supabase
        .from('exchange_meetings')
        .update({ parent_approved: true })
        .eq('id', meetingId);

      if (error) throw error;

      const { data: meeting } = await supabase
        .from('exchange_meetings')
        .select(`
          offers!exchange_meetings_offer_id_fkey(
            to_user_id,
            listings!offers_listing_id_fkey(title)
          )
        `)
        .eq('id', meetingId)
        .single();

      if (meeting?.offers) {
        await supabase.from('notifications').insert({
          user_id: meeting.offers.to_user_id,
          type: 'meeting_approved',
          title: 'Møte godkjent! ✓',
          message: `Forelderen din har godkjent møtet for "${meeting.offers.listings?.title}"`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-meetings'] });
      toast({
        title: "Godkjent!",
        description: "Møtet er godkjent",
      });
    },
  });

  const rejectMeetingMutation = useMutation({
    mutationFn: async (meetingId: string) => {
      const { error } = await supabase
        .from('exchange_meetings')
        .update({ status: 'cancelled' })
        .eq('id', meetingId);

      if (error) throw error;

      const { data: meeting } = await supabase
        .from('exchange_meetings')
        .select(`
          offers!exchange_meetings_offer_id_fkey(
            to_user_id,
            listings!offers_listing_id_fkey(title)
          )
        `)
        .eq('id', meetingId)
        .single();

      if (meeting?.offers) {
        await supabase.from('notifications').insert({
          user_id: meeting.offers.to_user_id,
          type: 'meeting_rejected',
          title: 'Møte avvist',
          message: `Forelderen din har avvist møtet for "${meeting.offers.listings?.title}"`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-meetings'] });
      toast({
        title: "Avvist",
        description: "Møtet er avvist",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ listingId, reason }: { listingId: string; reason: string }) => {
      const { error } = await supabase
        .from('listings')
        .update({ status: 'rejected' })
        .eq('id', listingId);

      if (error) throw error;

      // Get listing to send notification
      const { data: listing } = await supabase
        .from('listings')
        .select('user_id, title')
        .eq('id', listingId)
        .single();

      if (listing) {
        await supabase.from('notifications').insert({
          user_id: listing.user_id,
          type: 'listing_rejected',
          title: 'Annonse trenger endringer',
          message: `Din annonse "${listing.title}" trenger endringer: ${reason}`,
          link_url: `/listing/${listingId}/edit`,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-dashboard'] });
      setRejectionReason({});
      toast({
        title: "Avvist",
        description: "Barnet ditt har fått beskjed",
      });
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Foreldreoversikt</h1>
        </div>
      </div>

      <div className="container py-6 space-y-6">
        {/* Linked Children Section */}
        {linkedChildren && linkedChildren.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Koblede barn</h2>
              <Button 
                variant="outline"
                onClick={() => navigate('/scan-child-qr')}
              >
                <QrCode className="h-4 w-4 mr-2" />
                Legg til barn
              </Button>
            </div>
            
            {linkedChildren.map((link: any) => {
              const stats = childrenStats?.find(s => s.childId === link.child_id);
              return (
                <ParentChildCard
                  key={link.id}
                  childId={link.child_id}
                  childName={link.profiles?.full_name || 'Ukjent'}
                  childAvatar={link.profiles?.avatar_url}
                  activeListings={stats?.activeListings || 0}
                  pendingListings={stats?.pendingListings || 0}
                />
              );
            })}
          </div>
        )}

        {/* No children linked */}
        {(!linkedChildren || linkedChildren.length === 0) && (
          <Card>
            <CardContent className="py-12 text-center space-y-4">
              <QrCode className="h-16 w-16 mx-auto text-muted-foreground" />
              <div>
                <h3 className="font-semibold mb-2">Ingen barn koblet ennå</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Skann barnets QR-kode for å koble kontoen deres til din
                </p>
                <Button onClick={() => navigate('/scan-child-qr')}>
                  <QrCode className="h-4 w-4 mr-2" />
                  Skann QR-kode
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs for different approval types */}
        {linkedChildren && linkedChildren.length > 0 && (
          <Tabs defaultValue="listings" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="listings">
                Annonser {listings && listings.length > 0 && `(${listings.length})`}
              </TabsTrigger>
              <TabsTrigger value="offers">
                Tilbud {pendingOffers && pendingOffers.length > 0 && `(${pendingOffers.length})`}
              </TabsTrigger>
              <TabsTrigger value="meetings">
                Møter {pendingMeetings && pendingMeetings.length > 0 && `(${pendingMeetings.length})`}
              </TabsTrigger>
              <TabsTrigger value="contacts">
                Kontakter
              </TabsTrigger>
            </TabsList>

            <TabsContent value="listings" className="space-y-4 mt-4">
              {isLoading ? (
                <p className="text-center text-muted-foreground">Laster...</p>
              ) : listings && listings.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">Ingen ventende annonser</p>
                  </CardContent>
                </Card>
              ) : (
                listings?.map((listing: any) => (
                  <Card key={listing.id}>
                    <CardHeader>
                      <div className="flex items-start gap-4">
                        {listing.images?.[0] && (
                          <img
                            src={listing.images[0]}
                            alt={listing.title}
                            className="w-24 h-24 object-cover rounded"
                          />
                        )}
                        <div className="flex-1">
                          <CardTitle className="mb-2">{listing.title}</CardTitle>
                          <p className="text-sm text-muted-foreground mb-2">
                            Fra: {listing.profiles?.full_name}
                          </p>
                          <div className="flex gap-2 flex-wrap">
                            <Badge variant="outline">{listing.category}</Badge>
                            <Badge variant="outline">{listing.condition}</Badge>
                            <Badge>
                              {listing.listing_type === 'swap' ? 'Bytte' : listing.listing_type === 'sell' ? 'Selges' : 'Gis bort'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm">{listing.description}</p>
                      
                      <Textarea
                        placeholder="Årsak til avvisning (valgfritt)"
                        value={rejectionReason[listing.id] || ''}
                        onChange={(e) => setRejectionReason({ 
                          ...rejectionReason, 
                          [listing.id]: e.target.value 
                        })}
                        className="min-h-20"
                      />

                      <div className="flex gap-2">
                        <Button
                          onClick={() => approveMutation.mutate(listing.id)}
                          disabled={approveMutation.isPending}
                          className="flex-1"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Godkjenn
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => rejectMutation.mutate({
                            listingId: listing.id,
                            reason: rejectionReason[listing.id] || 'Trenger endringer'
                          })}
                          disabled={rejectMutation.isPending}
                          className="flex-1"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Avvis
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="offers" className="space-y-4 mt-4">
              {pendingOffers && pendingOffers.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">Ingen ventende tilbud</p>
                  </CardContent>
                </Card>
              ) : (
                pendingOffers?.map((offer: any) => (
                  <PendingApprovalCard
                    key={offer.id}
                    type="offer"
                    title={offer.listings?.title || 'Ukjent annonse'}
                    childName={offer.profiles?.full_name || 'Ukjent'}
                    onApprove={() => approveOfferMutation.mutate(offer.id)}
                    onReject={() => rejectOfferMutation.mutate(offer.id)}
                    isLoading={approveOfferMutation.isPending || rejectOfferMutation.isPending}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="meetings" className="space-y-4 mt-4">
              {pendingMeetings && pendingMeetings.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center">
                    <p className="text-muted-foreground">Ingen ventende møter</p>
                  </CardContent>
                </Card>
              ) : (
                pendingMeetings?.map((meeting: any) => (
                  <PendingApprovalCard
                    key={meeting.id}
                    type="meeting"
                    title={meeting.offers?.listings?.title || 'Ukjent annonse'}
                    childName="Barn"
                    details={{
                      location: meeting.location_type === 'home' ? 'Hjemme' : 
                                meeting.location_type === 'school' ? 'Skole' : 
                                meeting.custom_location || 'Avtalt sted',
                      date: meeting.meeting_date,
                      time: meeting.meeting_time
                    }}
                    onApprove={() => approveMeetingMutation.mutate(meeting.id)}
                    onReject={() => rejectMeetingMutation.mutate(meeting.id)}
                    isLoading={approveMeetingMutation.isPending || rejectMeetingMutation.isPending}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="contacts" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Kontaktimport & Personvern</CardTitle>
                  <CardDescription>
                    Administrer barnets tilgang til å importere kontakter og invitere venner
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Barn kan importere kontakter fra Google for å finne venner på plattformen.
                    Alle kontaktdata er kryptert og du kan slette dem når som helst.
                  </p>
                  
                  {linkedChildren?.map((link: any) => {
                    const childName = link.profiles?.full_name || 'Ukjent';
                    return (
                      <div key={link.id} className="p-4 border rounded-lg space-y-2">
                        <h4 className="font-semibold">{childName}</h4>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>• Samtykke til kontaktimport gjelder så lenge koblingen er aktiv</p>
                          <p>• Du kan når som helst trekke samtykke via "Slett importerte kontakter"</p>
                          <p>• Alle telefonnumre og e-poster krypteres før lagring</p>
                        </div>
                      </div>
                    );
                  })}

                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-semibold mb-2">GDPR-rettigheter</h4>
                    <ul className="text-sm space-y-1 list-disc list-inside">
                      <li>Rett til innsyn i data</li>
                      <li>Rett til sletting av data</li>
                      <li>Rett til å trekke samtykke</li>
                      <li>Rett til dataportabilitet</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default ParentDashboardPage;
