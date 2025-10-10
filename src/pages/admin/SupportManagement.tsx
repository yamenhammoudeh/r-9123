import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { MessageSquare, Send, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

const SupportManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: tickets } = useQuery({
    queryKey: ['support-tickets-admin', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('support_tickets' as any)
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

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: replies } = useQuery({
    queryKey: ['support-replies', selectedTicket?.id],
    queryFn: async () => {
      if (!selectedTicket) return [];
      const { data, error } = await supabase
        .from('support_ticket_replies' as any)
        .select(`
          *,
          profiles:user_id (
            full_name,
            avatar_url
          )
        `)
        .eq('ticket_id', selectedTicket.id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!selectedTicket,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('support_tickets' as any)
        .update({ status })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets-admin'] });
      toast({ title: 'Status oppdatert' });
    },
  });

  const replyMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('support_ticket_replies' as any).insert({
        ticket_id: selectedTicket.id,
        user_id: user?.id,
        message: replyMessage,
        is_internal: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-replies'] });
      setReplyMessage('');
      toast({ title: 'Svar sendt' });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-yellow-500';
      case 'in_progress': return 'bg-blue-500';
      case 'resolved': return 'bg-green-500';
      case 'closed': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Support Administrasjon</h2>
          <p className="text-muted-foreground">Håndter kundehenvendelser</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle</SelectItem>
            <SelectItem value="open">Åpne</SelectItem>
            <SelectItem value="in_progress">Under behandling</SelectItem>
            <SelectItem value="resolved">Løst</SelectItem>
            <SelectItem value="closed">Lukket</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4">
        {tickets?.map((ticket: any) => (
          <Card key={ticket.id} className="cursor-pointer" onClick={() => setSelectedTicket(ticket)}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{ticket.subject}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Fra: {ticket.profiles?.full_name || ticket.email}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(ticket.created_at), 'dd.MM.yyyy HH:mm')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge className={getStatusColor(ticket.status)}>{ticket.status}</Badge>
                  <Badge className={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                </div>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedTicket?.subject}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-4">
              <Select
                value={selectedTicket?.status}
                onValueChange={(status) =>
                  updateStatusMutation.mutate({ id: selectedTicket.id, status })
                }
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Åpen</SelectItem>
                  <SelectItem value="in_progress">Under behandling</SelectItem>
                  <SelectItem value="resolved">Løst</SelectItem>
                  <SelectItem value="closed">Lukket</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card>
              <CardContent className="p-4">
                <p className="text-sm font-medium mb-2">Opprinnelig melding:</p>
                <p className="text-sm">{selectedTicket?.message}</p>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {replies?.map((reply: any) => (
                <Card key={reply.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {reply.profiles?.full_name || 'Admin'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(reply.created_at), 'dd.MM.yyyy HH:mm')}
                        </p>
                        <p className="text-sm mt-2">{reply.message}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-2">
              <Textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Skriv ditt svar..."
                rows={4}
              />
              <Button onClick={() => replyMutation.mutate()} className="w-full">
                <Send className="h-4 w-4 mr-2" />
                Send svar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupportManagement;
