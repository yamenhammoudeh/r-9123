import { cleanMessage, parseOrder, parseReply, encodeReply, encodeCancel } from "@/lib/orderMessage";
import { OrderCard } from "@/components/OrderCard";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import ListingDetailModal from "@/components/ListingDetailModal";
import { markEntityNotificationsAsRead } from "@/lib/notificationHelpers";
import { cn } from "@/lib/utils";

const MessagesPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [showListingModal, setShowListingModal] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversations (with unread state from notifications)
  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('conversation_participants')
        .select(`
          conversation_id,
          conversations (id, created_at, listing_id)
        `)
        .eq('user_id', user.id);

      if (error) throw error;

      // Pull unread message notifications for this user once, group by conversation
      const { data: unreadNotifs } = await supabase
        .from('notifications')
        .select('entity_id')
        .eq('user_id', user.id)
        .eq('type', 'message')
        .eq('read', false);
      const unreadByConversation = new Set(
        (unreadNotifs || []).map((n: any) => n.entity_id).filter(Boolean)
      );

      const conversationsWithDetails = await Promise.all(
        data.map(async (cp) => {
          const { data: otherParticipant } = await supabase
            .from('conversation_participants')
            .select('user_id, profiles(full_name, avatar_url)')
            .eq('conversation_id', cp.conversation_id)
            .neq('user_id', user.id)
            .single();

          const { data: lastMessage } = await supabase
            .from('messages')
            .select('content, created_at')
            .eq('conversation_id', cp.conversation_id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          const listingId = cp.conversations?.listing_id;
          const { data: listing } = listingId
            ? await supabase.from('listings').select('images, title').eq('id', listingId).maybeSingle()
            : { data: null };

          return {
            id: cp.conversation_id,
            listingId: cp.conversations.listing_id,
            otherUser: otherParticipant?.profiles,
            lastMessage: lastMessage?.content ? cleanMessage(lastMessage.content) : lastMessage?.content,
            lastMessageTime: lastMessage?.created_at,
            listingImage: listing?.images?.[0],
            listingTitle: listing?.title,
            startedAt: cp.conversations.created_at,
            hasUnread: unreadByConversation.has(cp.conversation_id),
          };
        })
      );

      // Newest activity first: latest message, or when the chat started
      const timeOf = (c: (typeof conversationsWithDetails)[number]) =>
        new Date(c.lastMessageTime || c.startedAt || 0).getTime();
      return conversationsWithDetails.sort((a, b) => timeOf(b) - timeOf(a));
    },
    enabled: !!user,
  });

  // Fetch messages for selected conversation
  const { data: messages = [] } = useQuery({
    queryKey: ['messages', selectedConversation],
    queryFn: async () => {
      if (!selectedConversation) return [];
      
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', selectedConversation)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!selectedConversation,
  });

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!user || !selectedConversation) return;

      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConversation,
          sender_id: user.id,
          content,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ['messages', selectedConversation] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: () => {
      toast.error("Failed to send message");
    },
  });

  const handleSendMessage = () => {
    if (message.trim()) {
      sendMessageMutation.mutate(message);
    }
  };

  // Real-time subscription
  useEffect(() => {
    if (!selectedConversation) return;

    const channel = supabase
      .channel(`messages:${selectedConversation}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConversation}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['messages', selectedConversation] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConversation, queryClient]);

  const selectedConvDetails = conversations.find(c => c.id === selectedConversation);

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-card text-foreground px-4 py-2 border-b sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => navigate(-1)}
            className="text-primary"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold">{t("messages")}</h1>
        </div>
      </div>

      {/* Conversations List */}
      <div className="px-4 py-2 space-y-0">
        {conversations.length > 0 ? (
          conversations.map((conversation) => (
            <Card
              key={conversation.id}
              className={cn(
                "px-0 py-3 cursor-pointer transition-colors border-0 border-b border-border rounded-none shadow-none relative overflow-hidden",
                selectedConversation === conversation.id ? "bg-muted" : "",
                conversation.hasUnread ? "bg-primary/5" : ""
              )}
              onClick={() => {
                setSelectedConversation(conversation.id);
                if (user && conversation.hasUnread) {
                  markEntityNotificationsAsRead(user.id, "message", conversation.id).then(() => {
                    queryClient.invalidateQueries({ queryKey: ["conversations"] });
                    queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
                    queryClient.invalidateQueries({ queryKey: ["unread-notifications"] });
                  });
                }
              }}
            >
              {conversation.hasUnread && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
              )}
              <div className="flex gap-3">
                <Avatar className="w-12 h-12 flex-shrink-0">
                  <AvatarImage src={conversation.otherUser?.avatar_url} />
                  <AvatarFallback>{conversation.otherUser?.full_name?.[0] || '?'}</AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-1 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className={cn("text-base truncate", conversation.hasUnread ? "font-bold" : "font-semibold")}>
                        {conversation.otherUser?.full_name || 'Unknown'}
                      </h3>
                      {conversation.hasUnread && (
                        <Badge variant="default" className="h-4 text-[9px] px-1.5 flex-shrink-0">NY</Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {conversation.lastMessageTime ? new Date(conversation.lastMessageTime).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <p className={cn(
                    "text-sm line-clamp-1 mb-2",
                    conversation.hasUnread ? "text-foreground font-medium" : "text-muted-foreground"
                  )}>
                    {conversation.lastMessage || 'Ingen meldinger ennå'}
                  </p>
                </div>

                {conversation.listingImage && (
                  <img
                    src={conversation.listingImage}
                    alt="Listing"
                    className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                  />
                )}
              </div>
            </Card>
          ))
        ) : (
          <div className="text-center py-20">
            <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg mb-2">{t("noMessages")}</h3>
            <p className="text-sm text-muted-foreground">
              Start å bytte leker for å få meldinger!
            </p>
          </div>
        )}
      </div>

      {/* Chat Modal for Mobile - Full Screen */}
      {selectedConversation && (
        <div className="fixed inset-0 bg-background z-[100] flex flex-col">
          <div className="bg-primary text-primary-foreground p-4 flex items-center gap-3 flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedConversation(null)}
              className="text-primary-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            {selectedConvDetails?.listingImage && (
              <img 
                src={selectedConvDetails.listingImage} 
                alt={selectedConvDetails.listingTitle || 'Produkt'}
                className="w-10 h-10 rounded object-cover cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => {
                  const listingId = conversations.find(c => c.id === selectedConversation)?.listingId;
                  if (listingId) {
                    setSelectedListingId(listingId);
                    setShowListingModal(true);
                  }
                }}
              />
            )}
            
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">
                {selectedConvDetails?.otherUser?.full_name || 'Unknown'}
              </h3>
              {selectedConvDetails?.listingTitle && (
                <button
                  type="button"
                  onClick={() => {
                    const listingId = conversations.find(c => c.id === selectedConversation)?.listingId;
                    if (listingId) {
                      setSelectedListingId(listingId);
                      setShowListingModal(true);
                    }
                  }}
                  className="block max-w-full truncate text-left text-xs text-primary-foreground/90 underline decoration-primary-foreground/40 underline-offset-2"
                >
                  {selectedConvDetails.listingTitle}
                </button>
              )}
            </div>
            
            <Avatar className="w-10 h-10 flex-shrink-0">
              <AvatarImage src={selectedConvDetails?.otherUser?.avatar_url} />
              <AvatarFallback>{selectedConvDetails?.otherUser?.full_name?.[0] || '?'}</AvatarFallback>
            </Avatar>
          </div>

          <div className="flex-1 overflow-y-auto p-4 pb-2">
            <div className="space-y-3">
              {messages.map((msg) => {
                const isOwn = msg.sender_id === user?.id;
                const time = new Date(msg.created_at).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' });
                const parsed = parseReply(msg.content) ? null : parseOrder(msg.content);
                if (parsed?.order) {
                  const order = parsed.order;
                  const answer = messages.map((m: any) => parseReply(m.content)).find((x) => x?.msgId === msg.id);
                  return (
                    <div key={msg.id} className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
                      <OrderCard
                        order={order}
                        text={parsed.text}
                        isOwn={isOwn}
                        answer={answer}
                        busy={sendMessageMutation.isPending}
                        onOpen={(id) => { setSelectedListingId(id); setShowListingModal(true); }}
                        onCancel={isOwn ? (reason) => sendMessageMutation.mutate(encodeCancel(msg.id, `Jeg avbryter kjøpet. Årsak: ${reason}`)) : undefined}
                        onAnswer={(ok) => sendMessageMutation.mutate(ok
                          ? encodeReply(true, msg.id, `Godkjent! Jeg ${order.delivery === "ship" ? "sender lekene til adressen din" : "avtaler henting med deg"} 🎉`)
                          : encodeReply(false, msg.id, "Beklager, det passer ikke denne gangen."))}
                      />
                      <span className="mt-1 text-xs text-muted-foreground">{time}</span>
                    </div>
                  );
                }
                return (
                <div
                  key={msg.id}
                  className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                      msg.sender_id === user?.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <p className="text-sm">{cleanMessage(msg.content)}</p>
                    <span className="text-xs opacity-70 mt-1 block">
                      {time}
                    </span>
                  </div>
                </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="p-4 border-t bg-background flex-shrink-0 pb-safe">
            <div className="flex gap-2">
              <Input
                placeholder="Skriv en melding..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1"
              />
              <Button onClick={handleSendMessage} disabled={!message.trim() || sendMessageMutation.isPending} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Listing Detail Modal */}
      {selectedListingId && (
        <ListingDetailModal
          listingId={selectedListingId}
          open={showListingModal}
          onOpenChange={(open) => {
            setShowListingModal(open);
            if (!open) setSelectedListingId(null);
          }}
        />
      )}
    </div>
  );
};

export default MessagesPage;
