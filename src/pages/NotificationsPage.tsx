import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Bell,
  Check,
  Trash2,
  Repeat,
  Coins,
  MessageCircle,
  Heart,
  UserPlus,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { nb } from "date-fns/locale";
import { useEffect } from "react";
import { notificationStatusColor } from "@/lib/notificationHelpers";
import { cn } from "@/lib/utils";

const typeIcon = (type: string) => {
  if (type === "message") return MessageCircle;
  if (type.startsWith("offer")) {
    if (type.includes("accepted") || type.includes("completed")) return CheckCircle2;
    if (type.includes("declined") || type.includes("cancelled")) return XCircle;
    if (type.includes("countered")) return Repeat;
    return Coins;
  }
  if (type === "new_listing_from_followed") return Heart;
  if (type === "parent_linked") return UserPlus;
  if (type === "referral_reward") return Coins;
  return Bell;
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Subscribe to realtime notifications
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["unread-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", user!.id)
        .eq("read", false);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["unread-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["unread-messages-count"] });
      toast({
        title: "Markert som lest",
        description: "Alle varsler er markert som lest",
      });
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-semibold">Varsler</h1>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllAsReadMutation.mutate()}
            >
              <Check className="h-4 w-4 mr-2" />
              Merk alle som lest
            </Button>
          )}
        </div>
      </div>

      <div className="container py-6 space-y-2">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-muted rounded mb-2 w-3/4"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))
        ) : notifications && notifications.length > 0 ? (
          notifications.map((notification: any) => {
            const Icon = typeIcon(notification.type);
            const meta = notification.meta || {};
            const colors = notificationStatusColor(
              notification.type,
              meta.status
            );
            const isUnread = !notification.read;

            return (
              <Card
                key={notification.id}
                className={cn(
                  "cursor-pointer transition-colors overflow-hidden relative",
                  isUnread ? "bg-primary/5 border-primary/20" : ""
                )}
                onClick={() => {
                  if (isUnread) {
                    markAsReadMutation.mutate(notification.id);
                  }
                  if (notification.link_url) {
                    navigate(notification.link_url);
                  }
                }}
              >
                {/* Colored edge strip */}
                <div
                  className={cn(
                    "absolute left-0 top-0 bottom-0 w-1",
                    colors.edge
                  )}
                />
                <CardContent className="p-4 pl-5">
                  <div className="flex items-start gap-3">
                    {/* Product image or icon avatar */}
                    {notification.image_url ? (
                      <div className="relative flex-shrink-0">
                        <img
                          src={notification.image_url}
                          alt=""
                          className="w-14 h-14 rounded-lg object-cover"
                        />
                        <div
                          className={cn(
                            "absolute -bottom-1 -right-1 rounded-full p-1 border-2 border-background",
                            colors.iconBg
                          )}
                        >
                          <Icon className={cn("h-3 w-3", colors.iconText)} />
                        </div>
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "w-14 h-14 rounded-lg flex items-center justify-center flex-shrink-0",
                          colors.iconBg
                        )}
                      >
                        <Icon className={cn("h-6 w-6", colors.iconText)} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3
                          className={cn(
                            "text-sm leading-tight",
                            isUnread ? "font-bold" : "font-semibold"
                          )}
                        >
                          {notification.title}
                        </h3>
                        {isUnread && (
                          <Badge
                            variant="default"
                            className="h-5 text-[10px] px-1.5"
                          >
                            NY
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(
                          new Date(notification.created_at),
                          { addSuffix: true, locale: nb }
                        )}
                      </p>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotificationMutation.mutate(notification.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <div className="text-center py-12">
            <Bell className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Ingen varsler</h3>
            <p className="text-muted-foreground">
              Du vil motta varsler her når noe skjer
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
