import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Database, Download, Trash2, Plus } from 'lucide-react';
import { format } from 'date-fns';

const BackupManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: backups, isLoading } = useQuery({
    queryKey: ['database-backups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('database_backups' as any)
        .select(`
          *,
          profiles:created_by (
            full_name
          )
        `)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createBackupMutation = useMutation({
    mutationFn: async () => {
      // This would call an edge function to create a backup
      const { data, error } = await supabase.functions.invoke('create-backup');
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['database-backups'] });
      toast({ title: 'Backup startet', description: 'Dette kan ta noen minutter...' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const deleteBackupMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('database_backups' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['database-backups'] });
      toast({ title: 'Backup slettet' });
    },
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in_progress': return 'bg-blue-500';
      case 'failed': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Database className="h-7 w-7" />
            Database Backup
          </h2>
          <p className="text-muted-foreground">Administrer database-sikkerhetskopier</p>
        </div>
        <Button onClick={() => createBackupMutation.mutate()}>
          <Plus className="h-4 w-4 mr-2" />
          Opprett backup nå
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Backup Konfigurasjon</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm">
              <strong>Automatisk backup:</strong> Daglig kl. 03:00
            </p>
            <p className="text-sm">
              <strong>Oppbevaringsperiode:</strong> 30 dager
            </p>
            <p className="text-sm text-muted-foreground">
              Gamle backups slettes automatisk etter oppbevaringsperioden.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {isLoading ? (
          <div>Laster backups...</div>
        ) : (
          <>
            {backups?.map((backup: any) => (
              <Card key={backup.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <Database className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">
                            Backup fra {format(new Date(backup.created_at), 'dd.MM.yyyy HH:mm')}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Type: {backup.backup_type} •{' '}
                            {backup.file_size && `Størrelse: ${formatFileSize(backup.file_size)}`}
                          </p>
                          {backup.profiles && (
                            <p className="text-sm text-muted-foreground">
                              Opprettet av: {backup.profiles.full_name}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(backup.status)}>{backup.status}</Badge>
                      {backup.status === 'completed' && (
                        <Button size="sm" variant="outline">
                          <Download className="h-4 w-4 mr-1" />
                          Last ned
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteBackupMutation.mutate(backup.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default BackupManagement;
