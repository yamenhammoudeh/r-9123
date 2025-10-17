import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Share2, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const InviteFriendsDialog = () => {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [emails, setEmails] = useState("");
  const [phones, setPhones] = useState("");
  const [message, setMessage] = useState("Bli med meg på Lekebytte!");

  const handleSendInvites = async (channel: 'email' | 'sms' | 'whatsapp') => {
    setSending(true);
    try {
      const recipients = channel === 'email' 
        ? emails.split(',').map(e => e.trim()).filter(Boolean)
        : phones.split(',').map(p => p.trim()).filter(Boolean);

      if (recipients.length === 0) {
        throw new Error("Legg til minst én mottaker");
      }

      const { data, error } = await supabase.functions.invoke('send-invites', {
        body: {
          channel,
          recipients,
          message,
        }
      });

      if (error) throw error;

      toast.success(`${data.sent_count} invitasjoner sendt!`);
      setEmails("");
      setPhones("");
      setOpen(false);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Share2 className="mr-2 h-4 w-4" />
          Inviter venner
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Inviter venner til Lekebytte</DialogTitle>
          <DialogDescription>
            Del Lekebytte med venner og tjen coins!
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="email" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="email">E-post</TabsTrigger>
            <TabsTrigger value="sms">SMS</TabsTrigger>
            <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          </TabsList>

          <TabsContent value="email" className="space-y-4">
            <div>
              <Label htmlFor="emails">E-postadresser</Label>
              <Input
                id="emails"
                placeholder="ola@example.com, kari@example.com"
                value={emails}
                onChange={(e) => setEmails(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Skill med komma for flere adresser
              </p>
            </div>

            <div>
              <Label htmlFor="message">Melding</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
              />
            </div>

            <Button
              onClick={() => handleSendInvites('email')}
              disabled={sending}
              className="w-full"
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sender...
                </>
              ) : (
                'Send invitasjoner'
              )}
            </Button>
          </TabsContent>

          <TabsContent value="sms" className="space-y-4">
            <div>
              <Label htmlFor="phones">Telefonnummer</Label>
              <Input
                id="phones"
                placeholder="+4712345678, +4787654321"
                value={phones}
                onChange={(e) => setPhones(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Skill med komma for flere nummer
              </p>
            </div>

            <div>
              <Label htmlFor="sms-message">Melding</Label>
              <Textarea
                id="sms-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
              />
            </div>

            <Button
              onClick={() => handleSendInvites('sms')}
              disabled={sending}
              className="w-full"
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sender...
                </>
              ) : (
                'Send invitasjoner'
              )}
            </Button>
          </TabsContent>

          <TabsContent value="whatsapp" className="space-y-4">
            <div>
              <Label htmlFor="whatsapp-phones">Telefonnummer</Label>
              <Input
                id="whatsapp-phones"
                placeholder="+4712345678, +4787654321"
                value={phones}
                onChange={(e) => setPhones(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Skill med komma for flere nummer
              </p>
            </div>

            <div>
              <Label htmlFor="whatsapp-message">Melding</Label>
              <Textarea
                id="whatsapp-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
              />
            </div>

            <Button
              onClick={() => handleSendInvites('whatsapp')}
              disabled={sending}
              className="w-full"
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sender...
                </>
              ) : (
                'Send invitasjoner'
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
