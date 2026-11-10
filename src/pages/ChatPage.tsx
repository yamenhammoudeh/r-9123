import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Send, Check, X, ShoppingBag } from "lucide-react";
import { parseOrder, parseReply, encodeReply } from "@/lib/orderMessage";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { nb } from "date-fns/locale";
import { markEntityNotificationsAsRead } from "@/lib/notificationHelpers";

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
                <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[70%]`}>
                  <div
                    className={`rounded-lg px-4 py-2 ${
                      isOwn
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    {(() => {
                      const reply = parseReply(message.content);
                      if (reply) return (
                        <p className={`text-sm font-bold flex items-center gap-1.5`}>
                          {reply.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}{reply.text}
                        </p>
                      );
                      const { text, order } = parseOrder(message.content);
                      if (!order) return <p className="text-sm whitespace-pre-line">{message.content}</p>;
                      const answer = messages?.map((m: any) => parseReply(m.content)).find((r) => r?.msgId === message.id);
                      return (
                        <div className="space-y-2">
                          <p className="text-sm whitespace-pre-line">{text}</p>
                          <div className="rounded-md bg-background text-foreground p-2 space-y-1.5 min-w-[220px]">
                            <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground"><ShoppingBag className="h-3.5 w-3.5" />Kjøpsforespørsel</p>
                            {order.items.map((it) => (
                              <button key={it.id} type="button" onClick={() => navigate(`/listing/${it.id}`)}
                                className="flex w-full items-center gap-2 rounded-md p-1 text-left hover:bg-muted active:scale-[0.98]">
                                {it.image ? <img src={it.image} alt={it.title} className="h-12 w-12 rounded-md object-cover" /> : <div className="h-12 w-12 rounded-md bg-muted" />}
                                <span className="flex-1 text-sm font-semibold underline underline-offset-2 line-clamp-2">{it.title}</span>
                                <span className="text-sm font-bold">kr {it.price}</span>
                              </button>
                            ))}
                            {order.delivery === "ship" && <div className="flex justify-between text-xs px-1"><span>Frakt</span><span>kr {order.shipping}</span></div>}
                            <div className="flex justify-between text-sm font-extrabold border-t pt-1.5 px-1"><span>Totalt</span><span>kr {order.total}</span></div>
                            {answer ? (
                              <p className={`rounded-md py-2 text-center text-sm font-bold ${answer.ok ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                                {answer.ok ? "✅ Godkjent" : "❌ Avslått"}
                              </p>
                            ) : !isOwn ? (
                              <div className="grid grid-cols-2 gap-2 pt-1">
                                <Button size="lg" variant="outline" className="h-12 font-bold" disabled={sendMessageMutation.isPending}
                                  onClick={() => sendMessageMutation.mutate(encodeReply(false, message.id, "Beklager, det passer ikke denne gangen."))}>
                                  <X className="h-4 w-4 mr-1" />Avslå
                                </Button>
                                <Button size="lg" className="h-12 font-bold bg-success hover:bg-success/90 text-success-foreground" disabled={sendMessageMutation.isPending}
                                  onClick={() => sendMessageMutation.mutate(encodeReply(true, message.id, `Godkjent! Jeg ${order.delivery === "ship" ? "sender lekene til adressen din" : "avtaler henting med deg"} 🎉`))}>
                                  <Check className="h-4 w-4 mr-1" />Godkjenn
                                </Button>
                              </div>
                            ) : (
                              <p className="rounded-md bg-muted py-2 text-center text-xs font-bold text-muted-foreground">⏳ Venter på svar fra selger</p>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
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
