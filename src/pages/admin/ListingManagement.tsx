import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, Eye, Trash2, AlertCircle } from 'lucide-react';

const ListingManagement = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'delete' | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: listings, isLoading } = useQuery({
    queryKey: ['admin-listings', statusFilter, search],
    queryFn: async () => {
      let query = supabase
        .from('listings')
        .select(`
          *,
          profiles:user_id (
            full_name,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      if (search) {
        query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const updateListingMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      const { error } = await supabase
        .from('listings')
        .update({ status })
        .eq('id', id);

      if (error) throw error;

      // Log audit
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('admin_audit_log' as any).insert({
        admin_id: user?.id,
        action: `listing_${status}`,
        entity_type: 'listing',
        entity_id: id,
        details: { reason },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
      toast({ title: 'Annonse oppdatert' });
      setSelectedListing(null);
      setActionType(null);
      setRejectReason('');
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const deleteListingMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('listings').delete().eq('id', id);
      if (error) throw error;

      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('admin_audit_log' as any).insert({
        admin_id: user?.id,
        action: 'listing_deleted',
        entity_type: 'listing',
        entity_id: id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
      toast({ title: 'Annonse slettet' });
      setSelectedListing(null);
      setActionType(null);
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const handleAction = () => {
    if (!selectedListing || !actionType) return;

    if (actionType === 'delete') {
      deleteListingMutation.mutate(selectedListing.id);
    } else if (actionType === 'approve') {
      updateListingMutation.mutate({ id: selectedListing.id, status: 'active' });
    } else if (actionType === 'reject') {
      if (!rejectReason) {
        toast({ title: 'Vennligst oppgi en årsak', variant: 'destructive' });
        return;
      }
      updateListingMutation.mutate({ 
        id: selectedListing.id, 
        status: 'rejected', 
        reason: rejectReason 
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'rejected': return 'bg-red-500';
      case 'sold': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <Input
          placeholder="Søk etter annonser..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle statuser</SelectItem>
            <SelectItem value="active">Aktive</SelectItem>
            <SelectItem value="pending">Ventende</SelectItem>
            <SelectItem value="rejected">Avvist</SelectItem>
            <SelectItem value="sold">Solgt</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div>Laster...</div>
      ) : (
        <div className="grid gap-4">
          {listings?.map((listing: any) => (
            <Card key={listing.id}>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  {listing.images?.[0] && (
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      className="w-24 h-24 object-cover rounded"
                    />
                  )}
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{listing.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          av {listing.profiles?.full_name || 'Ukjent'}
                        </p>
                        <p className="text-sm mt-2 line-clamp-2">{listing.description}</p>
                      </div>
                      <Badge className={getStatusColor(listing.status)}>
                        {listing.status}
                      </Badge>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedListing(listing);
                          setActionType('approve');
                        }}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Godkjenn
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedListing(listing);
                          setActionType('reject');
                        }}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Avvis
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setSelectedListing(listing);
                          setActionType('delete');
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Slett
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!actionType} onOpenChange={() => setActionType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' && 'Godkjenn annonse'}
              {actionType === 'reject' && 'Avvis annonse'}
              {actionType === 'delete' && 'Slett annonse'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve' && 'Er du sikker på at du vil godkjenne denne annonsen?'}
              {actionType === 'reject' && 'Vennligst oppgi en årsak for avvisning:'}
              {actionType === 'delete' && 'Er du sikker på at du vil slette denne annonsen permanent?'}
            </DialogDescription>
          </DialogHeader>
          {actionType === 'reject' && (
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Årsak til avvisning..."
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionType(null)}>
              Avbryt
            </Button>
            <Button onClick={handleAction}>Bekreft</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ListingManagement;
