import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban, Repeat, BadgeDollarSign, Brain, PackageX, CalendarX, Hourglass, ShieldAlert, MapPinOff, PenLine, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { openConversation } from "@/lib/chat";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const REASONS = [
  { id: "other-toy", icon: Repeat, text: "Leken er byttet bort til noen andre" },
  { id: "sold", icon: BadgeDollarSign, text: "Leken er solgt" },
  { id: "changed-mind", icon: Brain, text: "Jeg har ombestemt meg" },
  { id: "keep", icon: Ban, text: "Jeg vil heller beholde leken" },
  { id: "broken", icon: PackageX, text: "Leken er ødelagt eller borte" },
  { id: "no-time", icon: CalendarX, text: "Vi finner ikke et tidspunkt som passer" },
  { id: "too-far", icon: MapPinOff, text: "Det er for langt å reise" },
  { id: "slow", icon: Hourglass, text: "Det tar for lang tid å få svar" },
  { id: "parent", icon: ShieldAlert, text: "En voksen sa nei" },
  { id: "custom", icon: PenLine, text: "Noe annet" },
];

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  offer: { id: string; status: string; listing_id?: string | null; from_user_id: string; to_user_id: string };
  isSent: boolean;
  otherName: string;
};

/** Stop a swap and tell the other family why, with one tap on a reason. */
export function StopSwapSheet({ open, onOpenChange, offer, isSent, otherName }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const chosen = REASONS.find((r) => r.id === reason);
  const reasonText = reason === "custom" ? custom.trim() : chosen?.text || "";

  const stop = useMutation({
    mutationFn: async () => {
      if (!reasonText) throw new Error("Velg en grunn først");
      // A request I received and never answered is a "no thanks"; everything else is "stopped".
      const status = !isSent && offer.status === "pending" ? "rejected" : "cancelled";
      const { error } = await supabase.from("offers").update({ status }).eq("id", offer.id);
      if (error) throw error;

      const otherId = isSent ? offer.to_user_id : offer.from_user_id;
      // Tell the other family: a notification, plus a friendly chat message (best effort).
      await supabase.from("notifications").insert({
        user_id: otherId,
        type: "offer_cancelled",
        title: "Byttet ble stoppet",
        message: `Grunn: ${reasonText}`,
        link_url: "/offers",
      });
      try {
        if (offer.listing_id) {
          const conv = await openConversation(offer.listing_id, otherId);
          await supabase.from("messages").insert({
            conversation_id: conv,
            sender_id: user?.id,
            content: `🛑 Jeg har stoppet byttet.\nGrunn: ${reasonText}\nTakk for at du ville bytte – lykke til! 😊`,
          });
        }
      } catch {
        /* the notification is enough */
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers-received"] });
      queryClient.invalidateQueries({ queryKey: ["offers-sent"] });
      queryClient.invalidateQueries({ queryKey: ["pending-offers-count"] });
      toast({ title: "Byttet er stoppet", description: `${otherName} har fått beskjed.` });
      onOpenChange(false);
      setReason(null);
      setCustom("");
    },
    onError: (e: Error) => toast({ title: "Kunne ikke stoppe byttet", description: e.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[96vw] max-w-md flex-col gap-0 overflow-hidden rounded-[14px] p-0" onClick={(e) => e.stopPropagation()}>
        <DialogHeader className="px-5 pb-3 pt-5 text-left">
          <DialogTitle className="text-xl font-extrabold">Stoppe byttet?</DialogTitle>
          <DialogDescription>Velg hvorfor, så sier vi fra til {otherName} på en hyggelig måte.</DialogDescription>
        </DialogHeader>
        <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-3" role="radiogroup" aria-label="Grunn">
          {REASONS.map((r) => {
            const active = reason === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setReason(r.id)}
                className={cn(
                  "flex min-h-[52px] w-full items-center gap-3 rounded-[10px] border-2 px-3 text-left transition-colors",
                  active ? "border-primary bg-primary/5" : "border-border bg-card",
                )}
              >
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-[8px]", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  <r.icon className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1 text-[15px] font-semibold">{r.text}</span>
                {active && <Check className="h-5 w-5 text-primary" strokeWidth={3} />}
              </button>
            );
          })}
          {reason === "custom" && (
            <Textarea
              autoFocus
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Skriv kort hvorfor …"
              className="rounded-[10px] text-base"
              rows={3}
            />
          )}
        </div>
        <div className="flex gap-2 border-t px-4 py-3">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-12 flex-1 rounded-[10px] border-2 font-bold">
            Avbryt
          </Button>
          <Button
            onClick={() => stop.mutate()}
            disabled={!reasonText || stop.isPending}
            className="h-12 flex-[1.4] rounded-[10px] bg-[#E41E3F] font-extrabold text-white hover:bg-[#C8102E]"
          >
            {stop.isPending ? "Stopper …" : "Stopp byttet"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
