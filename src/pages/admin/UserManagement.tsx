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
import { Search, Ban, UserX, Edit2, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

type UserWithEmail = {
  id: string;
  full_name: string;
  email: string;
  coins: number;
  user_roles?: { role: string }[];
  user_bans?: { id: string; is_active: boolean; ban_end: string | null; reason: string }[];
};

const UserManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserWithEmail | null>(null);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [banDuration, setBanDuration] = useState('7');
  const [banReason, setBanReason] = useState('');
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
          coins,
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

      // Fetch auth users to get emails (admin only operation)
      const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers();
      
      if (authError) {
        console.error('Could not fetch auth users:', authError);
        return profiles?.map(profile => ({
          id: profile.id,
          full_name: profile.full_name,
          email: 'Ingen e-post',
          coins: profile.coins,
          user_roles: profile.user_roles,
          user_bans: bans?.filter(ban => ban.user_id === profile.id) || [],
        })) || [];
      }

      // Merge email data and bans
      const usersWithEmails: UserWithEmail[] = profiles?.map(profile => {
        const authUser = authUsers?.find((u: any) => u.id === profile.id);
        const userBans = bans?.filter(ban => ban.user_id === profile.id) || [];
        
        return {
          id: profile.id,
          full_name: profile.full_name,
          email: authUser?.email || 'Ingen e-post',
          coins: profile.coins,
          user_roles: profile.user_roles,
          user_bans: userBans,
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
                  <TableHead>Navn</TableHead>
                  <TableHead>E-post</TableHead>
                  <TableHead>Rolle</TableHead>
                  <TableHead>Coins</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Handlinger</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      Laster...
                    </TableCell>
                  </TableRow>
                ) : users?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      Ingen brukere funnet
                    </TableCell>
                  </TableRow>
                ) : (
                  users?.map((user) => {
                    const activeBan = getActiveBan(user);
                    const role = user.user_roles?.[0]?.role || 'child';

                    return (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.full_name}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.email}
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
