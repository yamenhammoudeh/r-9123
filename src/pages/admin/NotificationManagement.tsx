import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Send, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NotificationManagement = () => {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [targetType, setTargetType] = useState<"all" | "specific">("all");
  const [specificUserIds, setSpecificUserIds] = useState("");

  const { data: allUsers } = useQuery({
    queryKey: ['all-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .order('full_name');
      
      if (error) throw error;
      return data;
    }
  });

  const sendNotificationMutation = useMutation({
    mutationFn: async () => {
      let userIds: string[];

      if (targetType === "all") {
        if (!allUsers || allUsers.length === 0) {
          throw new Error("Ingen brukere funnet");
        }
        userIds = allUsers.map(u => u.id);
      } else {
        userIds = specificUserIds.split(',').map(id => id.trim()).filter(id => id);
        if (userIds.length === 0) {
          throw new Error("Vennligst oppgi bruker-IDer");
        }
      }

      // Create database notifications
      const notifications = userIds.map(userId => ({
        user_id: userId,
        type: 'admin_message',
        title: title,
        message: message,
        link_url: '/notifications'
      }));

      const { error: dbError } = await supabase
        .from('notifications')
        .insert(notifications);

      if (dbError) throw dbError;

      // Send push notifications
      const { error: pushError } = await supabase.functions.invoke('send-notification', {
        body: {
          userIds,
          title,
          body: message,
          data: {
            type: 'admin_message',
            url: '/notifications'
          }
        }
      });

      if (pushError) throw pushError;

      return userIds.length;
    },
    onSuccess: (count) => {
      toast.success(`Varsel sendt til ${count} brukere!`);
      setTitle("");
      setMessage("");
      setSpecificUserIds("");
    },
    onError: (error: Error) => {
      toast.error(`Feil: ${error.message}`);
    }
  });

  const handleSend = () => {
    if (!title.trim() || !message.trim()) {
      toast.error("Vennligst fyll ut tittel og melding");
      return;
    }

    sendNotificationMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Varslingshåndtering</h2>
        <p className="text-muted-foreground">Send push-varsler til brukere</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send nytt varsel
          </CardTitle>
          <CardDescription>
            Send push-varsel til alle brukere eller spesifikke brukere
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="target">Mottakere</Label>
            <Select value={targetType} onValueChange={(v) => setTargetType(v as "all" | "specific")}>
              <SelectTrigger id="target">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Alle brukere ({allUsers?.length || 0})
                  </div>
                </SelectItem>
                <SelectItem value="specific">Spesifikke brukere</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {targetType === "specific" && (
            <div className="space-y-2">
              <Label htmlFor="user-ids">Bruker-IDer (kommaseparert)</Label>
              <Input
                id="user-ids"
                value={specificUserIds}
                onChange={(e) => setSpecificUserIds(e.target.value)}
                placeholder="uuid-1, uuid-2, uuid-3"
              />
              <p className="text-xs text-muted-foreground">
                Legg inn bruker-IDer separert med komma
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Tittel</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Viktig melding fra ToySwap"
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground">
              {title.length}/50 tegn
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Melding</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Skriv din melding her..."
              rows={4}
              maxLength={200}
            />
            <p className="text-xs text-muted-foreground">
              {message.length}/200 tegn
            </p>
          </div>

          <Button
            onClick={handleSend}
            disabled={sendNotificationMutation.isPending || !title.trim() || !message.trim()}
            className="w-full"
          >
            {sendNotificationMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            <Send className="mr-2 h-4 w-4" />
            Send varsel til {targetType === "all" ? `alle (${allUsers?.length || 0})` : "valgte brukere"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Instruksjoner for Native App</CardTitle>
          <CardDescription>Hvordan sette opp push-varsler i iOS og Android</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold">1. Firebase Setup</h3>
            <p className="text-sm text-muted-foreground">
              Du har allerede konfigurert Firebase credentials i backend. Nå må du:
            </p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
              <li>Gå til Firebase Console (console.firebase.google.com)</li>
              <li>Last ned google-services.json for Android</li>
              <li>Last ned GoogleService-Info.plist for iOS</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">2. Android Setup</h3>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
              <li>Plasser google-services.json i android/app/</li>
              <li>Oppdater android/build.gradle</li>
              <li>Oppdater android/app/build.gradle</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">3. iOS Setup</h3>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1 ml-4">
              <li>Plasser GoogleService-Info.plist i ios/App/App/</li>
              <li>Legg til Push Notifications capability i Xcode</li>
              <li>Konfigurer APNs authentication key</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">4. Testing</h3>
            <p className="text-sm text-muted-foreground">
              Kjør `npx cap sync` etter konfigurasjon, deretter test på ekte enhet eller emulator.
            </p>
          </div>

          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium mb-2">⚠️ Viktig for produksjon:</p>
            <p className="text-sm text-muted-foreground">
              Fjern development server URL fra capacitor.config.ts før du bygger for produksjon.
              Kommentér ut eller fjern hele `server`-seksjonen.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationManagement;
