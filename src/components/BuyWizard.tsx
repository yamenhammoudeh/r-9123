import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, ShoppingCart, Truck, MessageCircle, ArrowRight, ArrowLeft, MapPin, Package, Loader2, LocateFixed } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { encodeOrder } from "@/lib/orderMessage";
import { estimateShipping, estimateWeightKg } from "@/lib/shipping";

type Props = { open: boolean; onOpenChange: (o: boolean) => void; listing: any };
const STEPS = [
  { icon: ShoppingCart, label: "Handlekurv" },
  { icon: Truck, label: "Frakt" },
  { icon: MessageCircle, label: "Send" },
];

export const BuyWizard = ({ open, onOpenChange, listing }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const [step, setStep] = useState(1);
  const [cart, setCart] = useState<string[]>([listing.id]);
  const [delivery, setDelivery] = useState<"ship" | "pickup">("ship");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [locating, setLocating] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) { toast({ title: "GPS er ikke tilgjengelig", description: "Skriv inn adressen din i feltet." }); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&addressdetails=1&accept-language=no`);
        const j = await r.json(); const a = j.address || {};
        const street = [a.road, a.house_number].filter(Boolean).join(" ");
        const city = [a.postcode, a.city || a.town || a.village || a.municipality].filter(Boolean).join(" ");
        setAddress([street, city].filter(Boolean).join(", ") || j.display_name || "");
        toast({ title: "Adressen er hentet 📍", description: "Sjekk at den stemmer – du kan endre den." });
      } catch { toast({ title: "Fant ikke adressen", description: "Skriv den inn i feltet i stedet." }); }
      finally { setLocating(false); }
    }, () => { setLocating(false); toast({ title: "Fikk ikke tilgang til posisjon", description: "Gi tillatelse til posisjon, eller skriv inn adressen selv." }); }, { enableHighAccuracy: true, timeout: 10000 });
  };
  const [viewing, setViewing] = useState<any>(null);

  useEffect(() => { if (open) { setStep(1); setCart([listing.id]); } }, [open, listing.id]);

  const { data: sellerItems = [] } = useQuery({
    queryKey: ["seller-items", listing.user_id],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase.from("listings").select("id,title,price,images,category,listing_type,description")
        .eq("user_id", listing.user_id).eq("status", "active").gt("price", 0).limit(30);
      const rest = (data || []).filter(l => l.id !== listing.id);
      return [listing, ...rest];
    },
  });
  const { data: seller } = useQuery({
    queryKey: ["profile-name", listing.user_id], enabled: open,
    queryFn: async () => (await supabase.from("profiles").select("full_name").eq("id", listing.user_id).single()).data,
  });
  const { data: me } = useQuery({
    queryKey: ["my-address", user?.id], enabled: open && !!user,
    queryFn: async () => (await supabase.from("profiles").select("full_name,home_address,meeting_address,location").eq("id", user!.id).single()).data,
  });
  useEffect(() => { if (me && !address) setAddress(me.home_address || me.meeting_address || me.location || ""); }, [me]);

  const items = sellerItems.filter((l: any) => cart.includes(l.id));
  const subtotal = items.reduce((s: number, l: any) => s + Number(l.price || 0), 0);
  const kg = items.reduce((s: number, l: any) => s + estimateWeightKg(l.category), 0);
  const shipping = delivery === "ship" ? estimateShipping(kg) : 0;
  const total = subtotal + shipping;

  const autoMessage = useMemo(() => {
    const list = items.map((l: any) => `• ${l.title} (${formatPrice(Number(l.price))})`).join("\n");
    const firstName = seller?.full_name?.split(" ")[0] || "";
    return delivery === "ship"
      ? `Hei ${firstName}! 😊 Jeg er interessert i å kjøpe:\n${list}\n\nEr du villig til å sende ${items.length > 1 ? "dem" : "den"} til adressen min?\n📍 ${address || "(adresse)"}\n\nEstimert frakt: ${formatPrice(shipping)} (ca. ${kg.toFixed(1)} kg)\nTotalt: ${formatPrice(total)}\n\nGi meg beskjed om det passer!`
      : `Hei ${firstName}! 😊 Jeg er interessert i å kjøpe:\n${list}\n\nTotalt: ${formatPrice(total)}\nKan vi avtale et sted å møtes for henting?`;
  }, [items, address, delivery, shipping, total, kg, seller]);
  useEffect(() => { if (step === 3) setMessage(autoMessage); }, [step]);

  const send = async () => {
    if (!user) return;
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-or-get-conversation", { body: { listingId: listing.id, sellerId: listing.user_id } });
      if (error || !data?.conversationId) throw error || new Error("no conversation");
      const { error: mErr } = await supabase.from("messages").insert({ conversation_id: data.conversationId, sender_id: user.id, content: encodeOrder(message, { items: items.map((l: any) => ({ id: l.id, title: l.title, price: Number(l.price || 0), image: l.images?.[0] })), shipping, total, delivery, address: delivery === "ship" ? address : undefined }) });
      if (mErr) throw mErr;
      supabase.functions.invoke("demo-bot-reply", { body: { conversationId: data.conversationId } }).catch(() => {});
      toast({ title: "Forespørsel sendt! 🎉", description: "Selgeren får beskjed. Dere kan avtale resten i chatten." });
      onOpenChange(false);
      navigate(`/messages/${data.conversationId}`);
    } catch (e) {
      console.error(e);
      toast({ title: "Kunne ikke sende", description: "Prøv igjen, eller skriv til selgeren i chatten.", variant: "destructive" });
    } finally { setSending(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-lg h-[90vh] max-h-[90vh] p-0 gap-0 overflow-hidden rounded-[2rem] flex flex-col">
        <DialogHeader className="px-5 pt-5 pb-3 space-y-3">
          <DialogTitle className="text-xl font-bold text-center">Kjøp fra {seller?.full_name?.split(" ")[0] || "selgeren"}</DialogTitle>
          <div className="flex items-center justify-center gap-1.5">
            {STEPS.map((s, i) => (
              <div key={s.label} className={cn("flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition-all",
                step === i + 1 ? "bg-primary text-primary-foreground shadow-md" : step > i + 1 ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                {step > i + 1 ? <Check className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}{s.label}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-2">
          {step === 1 && (
            <>
              <p className="text-sm font-semibold mb-2">Vil du ha flere ting fra samme selger? Da betaler du bare én frakt 📦</p>
              <div className="grid grid-cols-2 gap-3">
                {sellerItems.map((l: any, i: number) => {
                  const on = cart.includes(l.id);
                  return (
                    <button key={l.id} type="button" style={{ animationDelay: `${i * 40}ms` }}
                      onClick={() => setCart(c => on ? c.filter(x => x !== l.id) : [...c, l.id])}
                      className={cn("relative aspect-square overflow-hidden rounded-xl text-left animate-fade-in transition-all active:scale-95", on ? "ring-[3px] ring-primary shadow-xl" : "ring-1 ring-border")}>
                      <img src={l.images?.[0] || "/placeholder.svg"} alt={l.title} className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-500", on && "scale-110")} />
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-foreground/80 to-transparent" />
                      <span className="absolute top-2 left-2 rounded-md bg-background/90 px-2 py-0.5 text-xs font-bold shadow">{formatPrice(Number(l.price))}</span>
                      <span className={cn("absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full shadow-lg transition-all", on ? "bg-primary text-primary-foreground" : "bg-background/80 text-transparent")}><Check className="h-5 w-5" strokeWidth={3} /></span>
                      <span role="button" onClick={(e) => { e.stopPropagation(); setViewing(l); }} className="absolute bottom-2 left-3 right-3 text-sm font-bold text-background line-clamp-2 underline decoration-background/50 underline-offset-2">{l.title}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {([["ship", Truck, "Send med post"], ["pickup", MapPin, "Hent selv"]] as const).map(([k, Icon, label]) => (
                  <button key={k} type="button" onClick={() => setDelivery(k)}
                    className={cn("flex flex-col items-center gap-2 rounded-3xl p-4 font-bold transition-all active:scale-95", delivery === k ? "bg-primary text-primary-foreground shadow-lg" : "bg-muted")}>
                    <Icon className="h-7 w-7" />{label}
                  </button>
                ))}
              </div>
              {delivery === "ship" && (
                <div>
                  <p className="text-sm font-semibold mb-1.5">Send til</p>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                    <Input value={address} onChange={e => setAddress(e.target.value)} placeholder="Gate, postnummer og sted" className="h-14 pl-10 rounded-2xl text-base" />
                  </div>
                  <button type="button" onClick={locate} disabled={locating}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-primary/40 bg-primary/5 py-3 text-sm font-bold text-primary active:scale-95 disabled:opacity-60">
                    {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
                    {locating ? "Finner adressen din…" : "Hent min adresse automatisk"}
                  </button>
                  <p className="mt-1 text-xs text-muted-foreground">Du kan alltid endre adressen i feltet over.</p>
                  {me && !me.home_address && <p className="mt-1 text-xs text-muted-foreground">Tips: lagre adressen din i profilen, så fylles den inn automatisk.</p>}
                </div>
              )}
              <div className="rounded-3xl bg-gradient-to-br from-primary/10 to-success/10 p-4 space-y-2">
                <Row label={`${items.length} ${items.length === 1 ? "vare" : "varer"}`} value={formatPrice(subtotal)} />
                {delivery === "ship" && <Row label={<span className="flex items-center gap-1.5"><Package className="h-4 w-4" />Estimert frakt (ca. {kg.toFixed(1)} kg)</span>} value={formatPrice(shipping)} />}
                <div className="border-t border-border pt-2"><Row label={<b>Totalt</b>} value={<b className="text-xl">{formatPrice(total)}</b>} /></div>
                {delivery === "ship" && <p className="text-[11px] text-muted-foreground">Frakten er et estimat basert på vanlig vekt for slike leker. Endelig pris avtaler du med selgeren.</p>}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-2xl bg-success/10 p-3 text-sm font-semibold text-success">
                <Check className="h-5 w-5" /> Vi har skrevet meldingen for deg – endre den hvis du vil
              </div>
              <Textarea value={message} onChange={e => setMessage(e.target.value)} className="min-h-[45vh] rounded-2xl text-base leading-relaxed" />
            </div>
          )}
        </div>

        <div className="border-t border-border bg-background/95 backdrop-blur px-4 py-3 flex gap-2">
          {step > 1 && <Button variant="outline" onClick={() => setStep(step - 1)} className="h-14 rounded-2xl px-5"><ArrowLeft className="h-5 w-5" /></Button>}
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)} disabled={items.length === 0 || (step === 2 && delivery === "ship" && !address.trim())} className="flex-1 h-14 rounded-2xl text-base font-bold shadow-lg">
              {items.length === 0 ? "Velg minst én ting" : step === 2 && delivery === "ship" && !address.trim() ? "Skriv inn adressen" : <>Neste · {formatPrice(total)} <ArrowRight className="ml-2 h-5 w-5" /></>}
            </Button>
          ) : (
            <Button onClick={send} disabled={sending || !message.trim()} className="flex-1 h-14 rounded-2xl text-base font-bold shadow-lg">
              {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Send forespørsel til selger 🚀"}
            </Button>
          )}
        </div>
      </DialogContent>
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="w-[94vw] max-w-md max-h-[85vh] overflow-y-auto rounded-xl p-0">
          {viewing && <>
            <img src={viewing.images?.[0] || "/placeholder.svg"} alt={viewing.title} className="w-full aspect-square object-cover" />
            <div className="p-4 space-y-2">
              <h3 className="text-xl font-bold">{viewing.title}</h3>
              <p className="text-lg font-bold text-primary">{formatPrice(Number(viewing.price))}</p>
              {viewing.description && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{viewing.description}</p>}
              <Button className="w-full h-12 rounded-lg" onClick={() => setViewing(null)}>Tilbake</Button>
            </div>
          </>}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};

const Row = ({ label, value }: { label: React.ReactNode; value: React.ReactNode }) => (
  <div className="flex items-center justify-between text-sm"><span>{label}</span><span className="font-semibold">{value}</span></div>
);
