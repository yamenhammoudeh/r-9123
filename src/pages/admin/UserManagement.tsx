import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Search, Ban, UserX, Edit2, Shield, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';

type UserWithEmail = {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  coins: number;
  avatar_url?: string;
  cover_image_url?: string;
  bio?: string;
  location?: string;
  phone_number?: string;
  home_address?: string;
  school_address?: string;
  meeting_address?: string;
  school_name?: string;
  parent_email?: string;
  date_of_birth?: string;
  hide_home_address?: boolean;
  hide_school_address?: boolean;
  hide_meeting_address?: boolean;
  phone_verified?: boolean;
  parent_approved?: boolean;
  notification_messages?: boolean;
  notification_offers?: boolean;
  notification_searches?: boolean;
  user_roles?: { role: string }[];
  user_bans?: { id: string; is_active: boolean; ban_end: string | null; reason: string }[];
  listings_count?: number;
};

const UserManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserWithEmail | null>(null);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [banDuration, setBanDuration] = useState('7');
  const [banReason, setBanReason] = useState('');
  const [editForm, setEditForm] = useState<Partial<UserWithEmail>>({});
  const [userListings, setUserListings] = useState<any[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const { data: users, isLoading } = useQuery<UserWithEmail[]>({
    queryKey: ['admin-users', searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select(`
          id,
          full_name,
          email,
          phone,
          coins,
          avatar_url,
          cover_image_url,
          bio,
          location,
          phone_number,
          home_address,
          school_address,
          meeting_address,
          school_name,
          parent_email,
          date_of_birth,
          hide_home_address,
          hide_school_address,
          hide_meeting_address,
          phone_verified,
          parent_approved,
          notification_messages,
          notification_offers,
          notification_searches,
          user_roles(role)
        `)
        .order('created_at', { ascending: false });

      if (searchTerm) {
        query = query.ilike('full_name', `%${searchTerm}%`);
      }

      const { data: profiles, error } = await query;
      if (error) throw error;

      // Fetch user bans separately
      const { data: bans } = await supabase
        .from('user_bans')
        .select('*')
        .eq('is_active', true);

      // Fetch listing counts for each user
      const { data: listingCounts } = await supabase
        .from('listings')
        .select('user_id')
        .eq('status', 'active');

      const listingsMap = new Map<string, number>();
      listingCounts?.forEach(listing => {
        listingsMap.set(listing.user_id, (listingsMap.get(listing.user_id) || 0) + 1);
      });

      // Map profiles with bans and listing counts
      const usersWithEmails: UserWithEmail[] = profiles?.map(profile => {
        const userBans = bans?.filter(ban => ban.user_id === profile.id) || [];
        
        return {
          ...profile,
          email: profile.email || 'Ingen e-post',
          phone: profile.phone || profile.phone_number || '',
          user_bans: userBans,
          listings_count: listingsMap.get(profile.id) || 0,
        };
      }) || [];

      return usersWithEmails;
    },
  });

  const banUserMutation = useMutation({
    mutationFn: async ({
      userId,
      duration,
      reason,
    }: {
      userId: string;
      duration: string;
      reason: string;
    }) => {
      const banEnd =
        duration === 'permanent'
          ? null
          : new Date(Date.now() + parseInt(duration) * 24 * 60 * 60 * 1000).toISOString();

      const { error } = await supabase.from('user_bans').insert({
        user_id: userId,
        banned_by: currentUser?.id,
        reason,
        ban_end: banEnd,
        is_active: true,
      });

      if (error) throw error;

      // Log audit
      await supabase.from('admin_audit_log').insert({
        admin_id: currentUser?.id,
        action: 'user_banned',
        entity_type: 'user',
        entity_id: userId,
        details: { duration, reason },
      });
    },
    onSuccess: () => {
      toast({
        title: 'Bruker utestengt',
        description: 'Brukeren har blitt utestengt fra plattformen.',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setBanDialogOpen(false);
      setBanReason('');
    },
    onError: () => {
      toast({
        title: 'Feil',
        description: 'Kunne ikke utestenge bruker.',
        variant: 'destructive',
      });
    },
  });

  const unbanUserMutation = useMutation({
    mutationFn: async (banId: string) => {
      const { error } = await supabase
        .from('user_bans')
        .update({ is_active: false })
        .eq('id', banId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: 'Utestengelse opphevet',
        description: 'Brukeren kan nå bruke plattformen igjen.',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async (data: { userId: string; updates: Partial<UserWithEmail> }) => {
      const { userId, updates } = data;

      // Skipping direct auth user updates on the client.
      // Email/phone will be stored on profiles only here to avoid permission errors.


      // Update profile data - persist email/phone directly in profiles
      const profileUpdates: any = { ...updates };
      // Remove non-column and relation fields
      delete profileUpdates.user_roles;
      delete profileUpdates.user_bans;
      delete profileUpdates.listings_count;
      delete profileUpdates.id;
      
      // Also update email and phone directly in profiles for immediate consistency
      if (updates.email) profileUpdates.email = updates.email;
      if (updates.phone || updates.phone_number) {
        profileUpdates.phone = updates.phone || updates.phone_number;
        profileUpdates.phone_number = updates.phone || updates.phone_number;
      }

      const { data: updatedRows, error: profileError } = await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('id', userId)
        .select('id');

      if (profileError) throw profileError;
      if (!updatedRows || updatedRows.length === 0) {
        throw new Error('Ingen rader ble oppdatert (mangler rettigheter?).');
      }

      // Log audit
      await supabase.from('admin_audit_log').insert({
        admin_id: currentUser?.id,
        action: 'user_updated',
        entity_type: 'user',
        entity_id: userId,
        details: updates,
      });
    },
    onSuccess: () => {
      toast({
        title: 'Bruker oppdatert',
        description: 'Brukerinformasjonen har blitt oppdatert.',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setEditDialogOpen(false);
    },
    onError: (error: any) => {
      console.error('User update error:', error);
      toast({
        title: 'Feil',
        description: `Kunne ikke oppdatere bruker: ${error.message || 'Ukjent feil'}`,
        variant: 'destructive',
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      // First, delete all user's listings
      const { error: listingsError } = await supabase
        .from('listings')
        .delete()
        .eq('user_id', userId);
      
      if (listingsError) {
        console.error('Error deleting listings:', listingsError);
        throw new Error('Kunne ikke slette brukerens annonser');
      }

      // Delete user from auth (will cascade delete profile and related data)
      const { error: authError } = await supabase.auth.admin.deleteUser(userId);
      if (authError) {
        console.error('Error deleting user:', authError);
        throw new Error('Kunne ikke slette bruker');
      }

      // Log audit
      await supabase.from('admin_audit_log').insert({
        admin_id: currentUser?.id,
        action: 'user_deleted',
        entity_type: 'user',
        entity_id: userId,
        details: {},
      });
    },
    onSuccess: () => {
      toast({
        title: 'Bruker slettet',
        description: 'Brukeren og alle annonser har blitt permanent slettet.',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setEditDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: 'Feil',
        description: error.message || 'Kunne ikke slette bruker.',
        variant: 'destructive',
      });
    },
  });

  const handleBanUser = () => {
    if (!selectedUser || !banReason.trim()) {
      toast({
        title: 'Feil',
        description: 'Vennligst angi en årsak for utestengelsen.',
        variant: 'destructive',
      });
      return;
    }

    banUserMutation.mutate({
      userId: selectedUser.id,
      duration: banDuration,
      reason: banReason,
    });
  };

  const handleEditUser = async (user: UserWithEmail) => {
    setSelectedUser(user);
    setEditForm({
      ...user,
      email: user.email || '',
      phone_number: user.phone || user.phone_number || '',
    });
    setEditDialogOpen(true);
    
    // Fetch user's listings
    setLoadingListings(true);
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setUserListings(data || []);
    } catch (error: any) {
      toast({
        title: 'Feil',
        description: `Kunne ikke laste annonser: ${error.message}`,
        variant: 'destructive',
      });
      setUserListings([]);
    } finally {
      setLoadingListings(false);
    }
  };

  const handleUpdateUser = () => {
    if (!selectedUser) return;
    
    updateUserMutation.mutate({
      userId: selectedUser.id,
      updates: editForm,
    });
  };

  const handleDeleteUser = (userId: string, userName: string) => {
    if (!confirm(`Er du sikker på at du vil slette ${userName}? Dette kan ikke angres!`)) {
      return;
    }
    
    deleteUserMutation.mutate(userId);
  };

  const getActiveBan = (user: any) => {
    return user.user_bans?.find((ban: any) => ban.is_active);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Brukeradministrasjon</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Søk etter brukere..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bruker</TableHead>
                  <TableHead>E-post</TableHead>
                  <TableHead>Telefon</TableHead>
                  <TableHead>Rolle</TableHead>
                  <TableHead>Coins</TableHead>
                  <TableHead>Annonser</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Handlinger</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center">
                      Laster...
                    </TableCell>
                  </TableRow>
                ) : users?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center">
                      Ingen brukere funnet
                    </TableCell>
                  </TableRow>
                ) : (
                  users?.map((user) => {
                    const activeBan = getActiveBan(user);
                    const role = user.user_roles?.[0]?.role || 'child';

                    return (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={user.avatar_url || ''} />
                              <AvatarFallback>
                                {user.full_name.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{user.full_name}</div>
                              {user.location && (
                                <div className="text-xs text-muted-foreground">{user.location}</div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.email}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.phone || user.phone_number || 'Ingen telefon'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              role === 'admin'
                                ? 'default'
                                : role === 'parent'
                                ? 'secondary'
                                : 'outline'
                            }
                          >
                            <Shield className="h-3 w-3 mr-1" />
                            {role}
                          </Badge>
                        </TableCell>
                        <TableCell>{user.coins} coins</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {user.listings_count || 0} annonser
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {activeBan ? (
                            <Badge variant="destructive">
                              <Ban className="h-3 w-3 mr-1" />
                              Utestengt
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-green-600">
                              Aktiv
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditUser(user)}
                            >
                              <Edit2 className="h-4 w-4 mr-1" />
                              Rediger
                            </Button>
                            {activeBan ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => unbanUserMutation.mutate(activeBan.id)}
                              >
                                Opphev
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setBanDialogOpen(true);
                                }}
                              >
                                <Ban className="h-4 w-4 mr-1" />
                                Utesteng
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteUser(user.id, user.full_name)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Slett
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Rediger bruker</DialogTitle>
            <DialogDescription>
              Oppdater brukerinformasjon for {selectedUser?.full_name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Avatar */}
            {selectedUser?.avatar_url && (
              <div className="flex justify-center">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={selectedUser.avatar_url} />
                  <AvatarFallback className="text-2xl">
                    {selectedUser.full_name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
            )}

            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Fullt navn</Label>
                <Input
                  value={editForm.full_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label>E-post</Label>
                <Input
                  type="email"
                  value={editForm.email || ''}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Telefonnummer</Label>
                <Input
                  value={editForm.phone_number || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                />
              </div>
              <div>
                <Label>Fødselsdato</Label>
                <Input
                  type="date"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                />
              </div>
              <div>
                <Label>Coins</Label>
                <Input
                  type="number"
                  value={editForm.coins || 0}
                  onChange={(e) => setEditForm({ ...editForm, coins: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Plassering</Label>
                <Input
                  value={editForm.location || ''}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                />
              </div>
            </div>

            {/* Bio */}
            <div>
              <Label>Bio</Label>
              <Textarea
                value={editForm.bio || ''}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                rows={3}
              />
            </div>

            {/* Addresses */}
            <div className="space-y-4">
              <h3 className="font-semibold">Adresser</h3>
              <div className="grid gap-4">
                <div>
                  <Label>Hjemmeadresse</Label>
                  <Input
                    value={editForm.home_address || ''}
                    onChange={(e) => setEditForm({ ...editForm, home_address: e.target.value })}
                  />
                  <div className="flex items-center gap-2 mt-2">
                    <Switch
                      checked={editForm.hide_home_address || false}
                      onCheckedChange={(checked) => setEditForm({ ...editForm, hide_home_address: checked })}
                    />
                    <Label className="text-sm">Skjul hjemmeadresse</Label>
                  </div>
                </div>
                <div>
                  <Label>Skoleadresse</Label>
                  <Input
                    value={editForm.school_address || ''}
                    onChange={(e) => setEditForm({ ...editForm, school_address: e.target.value })}
                  />
                  <div className="flex items-center gap-2 mt-2">
                    <Switch
                      checked={editForm.hide_school_address || false}
                      onCheckedChange={(checked) => setEditForm({ ...editForm, hide_school_address: checked })}
                    />
                    <Label className="text-sm">Skjul skoleadresse</Label>
                  </div>
                </div>
                <div>
                  <Label>Møteadresse</Label>
                  <Input
                    value={editForm.meeting_address || ''}
                    onChange={(e) => setEditForm({ ...editForm, meeting_address: e.target.value })}
                  />
                  <div className="flex items-center gap-2 mt-2">
                    <Switch
                      checked={editForm.hide_meeting_address || false}
                      onCheckedChange={(checked) => setEditForm({ ...editForm, hide_meeting_address: checked })}
                    />
                    <Label className="text-sm">Skjul møteadresse</Label>
                  </div>
                </div>
              </div>
            </div>

            {/* School & Parent */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Skolenavn</Label>
                <Input
                  value={editForm.school_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, school_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Forelder e-post</Label>
                <Input
                  type="email"
                  value={editForm.parent_email || ''}
                  onChange={(e) => setEditForm({ ...editForm, parent_email: e.target.value })}
                />
              </div>
            </div>

            {/* Notifications */}
            <div className="space-y-3">
              <h3 className="font-semibold">Varslinger</h3>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editForm.notification_messages || false}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, notification_messages: checked })}
                />
                <Label>Meldingsvarsler</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editForm.notification_offers || false}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, notification_offers: checked })}
                />
                <Label>Tilbudsvarsler</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editForm.notification_searches || false}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, notification_searches: checked })}
                />
                <Label>Søkevarsler</Label>
              </div>
            </div>

            {/* Status Flags */}
            <div className="space-y-3">
              <h3 className="font-semibold">Status</h3>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editForm.phone_verified || false}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, phone_verified: checked })}
                />
                <Label>Telefon verifisert</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={editForm.parent_approved || false}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, parent_approved: checked })}
                />
                <Label>Forelder godkjent</Label>
              </div>
            </div>

            {/* User Listings */}
            <div className="space-y-3">
              <h3 className="font-semibold">Brukerens annonser ({userListings.length})</h3>
              {loadingListings ? (
                <div className="text-center py-4 text-muted-foreground">Laster annonser...</div>
              ) : userListings.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">Ingen annonser funnet</div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {userListings.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {listing.images?.[0] && (
                          <img 
                            src={listing.images[0]} 
                            alt={listing.title}
                            className="w-12 h-12 object-cover rounded"
                          />
                        )}
                        <div>
                          <div className="font-medium">{listing.title}</div>
                          <div className="text-sm text-muted-foreground">
                            {listing.category} • {listing.status}
                          </div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(`/listing/${listing.id}`, '_blank')}
                      >
                        Vis
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex justify-between items-center">
            <Button 
              variant="destructive" 
              onClick={() => selectedUser && handleDeleteUser(selectedUser.id, selectedUser.full_name)}
              className="mr-auto"
            >
              <UserX className="h-4 w-4 mr-2" />
              Slett bruker
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Avbryt
              </Button>
              <Button onClick={handleUpdateUser}>
                Lagre endringer
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban Dialog */}
      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Utesteng bruker</DialogTitle>
            <DialogDescription>
              Du er i ferd med å utestenge {selectedUser?.full_name}. Vennligst angi varighet
              og årsak.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Varighet</Label>
              <Select value={banDuration} onValueChange={setBanDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 dager</SelectItem>
                  <SelectItem value="30">30 dager</SelectItem>
                  <SelectItem value="90">3 måneder</SelectItem>
                  <SelectItem value="permanent">Permanent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Årsak (obligatorisk)</Label>
              <Textarea
                placeholder="Beskriv hvorfor brukeren blir utestengt..."
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setBanDialogOpen(false)}>
              Avbryt
            </Button>
            <Button
              variant="destructive"
              onClick={handleBanUser}
              disabled={!banReason.trim()}
            >
              Utesteng bruker
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManagement;
