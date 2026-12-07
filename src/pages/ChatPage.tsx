import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Send, Check, X } from "lucide-react";
import { parseOrder, parseReply, encodeReply, encodeCancel } from "@/lib/orderMessage";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { nb } from "date-fns/locale";
import { markEntityNotificationsAsRead } from "@/lib/notificationHelpers";
import { OrderCard } from "@/components/OrderCard";

const ChatPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [newMessage, setNewMessage] = useState("");

  // Fetch conversation details
  const { data: conversation } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          listings (title, images)
        `)
        .eq('id', conversationId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!conversationId
  });

  // Fetch messages
  const { data: messages } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          profiles:sender_id (
            full_name,
            avatar_url
          )
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!conversationId
  });

  // Subscribe to realtime messages
  // Auto-mark message notifications for this conversation as read
  useEffect(() => {
    if (!user?.id || !conversationId) return;
    markEntityNotificationsAsRead(user.id, "message", conversationId).then(() => {
      queryClient.invalidateQueries({ queryKey: ["unread-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    });
  }, [user?.id, conversationId, queryClient]);

  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId!,
          sender_id: user.id,
          content
        });

      if (error) throw error;
      // Fire-and-forget: demo users auto-reply via AI
      supabase.functions.invoke('demo-bot-reply', { body: { conversationId } }).catch(() => {});
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    },
    onError: (error) => {
      toast({
        title: "Feil",
        description: "Kunne ikke sende melding",
        variant: "destructive"
      });
    }
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      sendMessageMutation.mutate(newMessage);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-semibold">{conversation?.listings?.title || 'Chat'}</h1>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-4 py-4">
        <div className="space-y-4">
          {messages?.map((message) => {
            const isOwn = message.sender_id === user?.id;
            
            return (
              <div
                key={message.id}
                className={`flex items-start gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={message.profiles?.avatar_url} />
                  <AvatarFallback>{message.profiles?.full_name?.[0]}</AvatarFallback>
                </Avatar>
                <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[80%]`}>
                  {(() => {
                    const reply = parseReply(message.content);
                    const parsed = reply ? null : parseOrder(message.content);
                    if (parsed?.order) {
                      const answer = messages?.map((m: any) => parseReply(m.content)).find((r) => r?.msgId === message.id);
                      const order = parsed.order;
                      return (
                        <OrderCard
                          order={order}
                          text={parsed.text}
                          isOwn={isOwn}
                          answer={answer}
                          busy={sendMessageMutation.isPending}
                          onOpen={(id) => navigate(`/listing/${id}`)}
                          onCancel={isOwn ? (reason) => sendMessageMutation.mutate(encodeCancel(message.id, `Jeg avbryter kjøpet. Årsak: ${reason}`)) : undefined}
                          onAnswer={(ok) => sendMessageMutation.mutate(ok
                            ? encodeReply(true, message.id, `Godkjent! Jeg ${order.delivery === "ship" ? "sender lekene til adressen din" : "avtaler henting med deg"} 🎉`)
                            : encodeReply(false, message.id, "Beklager, det passer ikke denne gangen."))}
                        />
                      );
                    }
                    return (
                      <div className={`rounded-lg px-4 py-2 ${isOwn ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                        {reply ? (
                          <p className="text-sm font-bold flex items-center gap-1.5">
                            {reply.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}{reply.text}
                          </p>
                        ) : (
                          <p className="text-sm whitespace-pre-line">{message.content}</p>
                        )}
                      </div>
                    );
                  })()}
                  <span className="text-xs text-muted-foreground mt-1">
                    {format(new Date(message.created_at), 'HH:mm', { locale: nb })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t p-4 bg-background">
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Skriv en melding..."
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={!newMessage.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;
