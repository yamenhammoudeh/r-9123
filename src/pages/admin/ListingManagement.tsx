import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { CheckCircle, XCircle, Eye, Trash2, AlertCircle, Edit2, Upload, X } from 'lucide-react';

const ListingManagement = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'delete' | 'edit' | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [editForm, setEditForm] = useState<any>({});
  const [uploading, setUploading] = useState(false);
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

  const updateListingDetailsMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { error } = await supabase
        .from('listings')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('admin_audit_log' as any).insert({
        admin_id: user?.id,
        action: 'listing_updated',
        entity_type: 'listing',
        entity_id: id,
        details: updates,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
      toast({ title: 'Annonse oppdatert' });
      setSelectedListing(null);
      setActionType(null);
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedListing) return;

    if (!file.type.startsWith('image/')) {
      toast({ title: 'Ugyldig fil', description: 'Vennligst last opp et bilde.', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${selectedListing.user_id}/${Date.now()}_main.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('listing-images')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('listing-images')
        .getPublicUrl(fileName);

      const updatedImages = [...(editForm.images || []), publicUrl];
      setEditForm({ ...editForm, images: updatedImages });

      toast({ title: 'Bilde lastet opp', description: 'Husk å lagre endringene.' });
    } catch (error: any) {
      toast({ title: 'Opplastingsfeil', description: error.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async (index: number) => {
    if (!editForm.images) return;

    const imageUrl = editForm.images[index];
    try {
      const path = imageUrl.split('/').slice(-2).join('/');
      await supabase.storage.from('listing-images').remove([path]);
      
      const updatedImages = editForm.images.filter((_: any, i: number) => i !== index);
      setEditForm({ ...editForm, images: updatedImages });
      
      toast({ title: 'Bilde fjernet', description: 'Husk å lagre endringene.' });
    } catch (error: any) {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    }
  };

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
    } else if (actionType === 'edit') {
      updateListingDetailsMutation.mutate({
        id: selectedListing.id,
        updates: editForm,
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
                          setEditForm(listing);
                          setActionType('edit');
                        }}
                      >
                        <Edit2 className="h-4 w-4 mr-1" />
                        Rediger
                      </Button>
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
        <DialogContent className={actionType === 'edit' ? 'max-w-3xl max-h-[90vh] overflow-y-auto' : ''}>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'edit' && 'Rediger annonse'}
              {actionType === 'approve' && 'Godkjenn annonse'}
              {actionType === 'reject' && 'Avvis annonse'}
              {actionType === 'delete' && 'Slett annonse'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'edit' && 'Rediger alle detaljer for annonsen'}
              {actionType === 'approve' && 'Er du sikker på at du vil godkjenne denne annonsen?'}
              {actionType === 'reject' && 'Vennligst oppgi en årsak for avvisning:'}
              {actionType === 'delete' && 'Er du sikker på at du vil slette denne annonsen permanent?'}
            </DialogDescription>
          </DialogHeader>

          {actionType === 'edit' && (
            <div className="space-y-4">
              <div>
                <Label>Tittel</Label>
                <Input
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                />
              </div>
              
              <div>
                <Label>Beskrivelse</Label>
                <Textarea
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Kategori</Label>
                  <Input
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Tilstand</Label>
                  <Select 
                    value={editForm.condition || ''} 
                    onValueChange={(value) => setEditForm({ ...editForm, condition: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="som ny">Som ny</SelectItem>
                      <SelectItem value="veldig god">Veldig god</SelectItem>
                      <SelectItem value="god">God</SelectItem>
                      <SelectItem value="slitt">Slitt</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Pris</Label>
                  <Input
                    type="number"
                    value={editForm.price || ''}
                    onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Type</Label>
                  <Select 
                    value={editForm.listing_type || ''} 
                    onValueChange={(value) => setEditForm({ ...editForm, listing_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="swap">Bytte</SelectItem>
                      <SelectItem value="sell">Selge</SelectItem>
                      <SelectItem value="giveaway">Gi bort</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Plassering</Label>
                <Input
                  value={editForm.location || ''}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                />
              </div>

              <div>
                <Label>Status</Label>
                <Select 
                  value={editForm.status || ''} 
                  onValueChange={(value) => setEditForm({ ...editForm, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktiv</SelectItem>
                    <SelectItem value="pending">Ventende</SelectItem>
                    <SelectItem value="sold">Solgt</SelectItem>
                    <SelectItem value="rejected">Avvist</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Bilder</Label>
                {editForm.images && editForm.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 mt-2 mb-3">
                    {editForm.images.map((url: string, index: number) => (
                      <div key={index} className="relative">
                        <img
                          src={url}
                          alt={`Bilde ${index + 1}`}
                          className="w-full h-24 object-cover rounded"
                        />
                        <Button
                          size="icon"
                          variant="destructive"
                          className="absolute top-1 right-1 h-6 w-6"
                          onClick={() => handleRemoveImage(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <Label htmlFor="image-upload" className="cursor-pointer">
                  <div className="border-2 border-dashed rounded-lg p-4 text-center hover:border-primary transition-colors">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {uploading ? 'Laster opp...' : 'Klikk for å laste opp bilde'}
                    </p>
                  </div>
                </Label>
                <Input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={uploading}
                />
              </div>
            </div>
          )}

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
            <Button onClick={handleAction}>
              {actionType === 'edit' ? 'Lagre endringer' : 'Bekreft'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ListingManagement;
