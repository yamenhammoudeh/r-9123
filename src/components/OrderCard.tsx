import { useState } from "react";
import { Ban, Check, Clock, MapPin, Package, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VintagePriceTag } from "@/components/VintagePriceTag";
import type { OrderData } from "@/lib/orderMessage";
import { cn } from "@/lib/utils";

type Props = {
  order: OrderData;
  text: string;
  isOwn: boolean;
  answer?: { ok: boolean; cancelled?: boolean; text?: string } | null;
  busy?: boolean;
  onOpen: (id: string) => void;
  onAnswer: (ok: boolean) => void;
  /** Buyer withdraws the request; the reason goes into the chat. */
  onCancel?: (reason: string) => void;
};

const CANCEL_REASONS = [
  "Jeg ombestemte meg",
  "Fant en annen leke",
  "Frakten ble for dyr",
  "Selgeren svarer ikke",
  "Bestilte ved en feil",
  "Annet",
];

/** A purchase request in the chat, shown as a product card instead of a wall of text. */
export function OrderCard({ order, text, isOwn, answer, busy, onOpen, onAnswer, onCancel }: Props) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [other, setOther] = useState("");
  const weight = text.match(/ca\.\s*([\d.,]+)\s*kg/i)?.[1];
  const address = (order.address || text.match(/📍\s*(.+)/)?.[1] || "").replace(/\s+,/g, ",").trim();
  const subtotal = order.items.reduce((s, it) => s + Number(it.price || 0), 0);
  const single = order.items.length === 1 ? order.items[0] : null;
  const status = answer ? (answer.cancelled ? "cancel" : answer.ok ? "ok" : "no") : "wait";
  const finalReason = reason === "Annet" ? other.trim() || "Annet" : reason;

  return (
    <article className="w-[280px] max-w-full overflow-hidden rounded-[16px] bg-card text-foreground shadow-[0_1px_2px_rgba(16,24,48,0.06),0_8px_20px_-8px_rgba(16,24,48,0.14)] ring-1 ring-black/[0.06]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
          <ShoppingBag className="h-4 w-4" /> {isOwn ? "Du vil kjøpe" : "Vil kjøpe av deg"}
        </span>
        <span className={cn(
          "flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-xs font-bold",
          status === "ok" && "bg-success/15 text-success",
          status === "no" && "bg-destructive/10 text-destructive",
          status === "wait" && "bg-[hsl(var(--sun-soft))] text-foreground",
          status === "cancel" && "bg-muted text-muted-foreground",
        )}>
          {status === "ok" ? <><Check className="h-3.5 w-3.5" strokeWidth={3} />Godkjent</>
            : status === "no" ? <><X className="h-3.5 w-3.5" strokeWidth={3} />Avslått</>
            : status === "cancel" ? <><Ban className="h-3.5 w-3.5" />Avbrutt</>
            : <><Clock className="h-3.5 w-3.5" />Venter</>}
        </span>
      </div>

      {/* Product */}
      {single ? (
        <button type="button" onClick={() => onOpen(single.id)} className="block w-full text-left">
          <div className="relative aspect-[4/3] overflow-hidden bg-muted">
            {single.image ? <img src={single.image} alt={single.title} className="h-full w-full object-cover" /> : null}
            <VintagePriceTag price={Number(single.price)} position="top-left" />
          </div>
          <p className="line-clamp-2 px-3 pt-2.5 text-[15px] font-bold leading-snug">{single.title}</p>
        </button>
      ) : (
        <ul className="divide-y divide-border/70 border-y border-border/70">
          {order.items.map((it) => (
            <li key={it.id}>
              <button type="button" onClick={() => onOpen(it.id)} className="flex w-full items-center gap-3 px-3 py-2 text-left active:bg-muted">
                {it.image ? <img src={it.image} alt="" className="h-14 w-14 shrink-0 rounded-[10px] object-cover" /> : <span className="h-14 w-14 shrink-0 rounded-[10px] bg-muted" />}
                <span className="line-clamp-2 flex-1 text-sm font-semibold">{it.title}</span>
                <span className="text-sm font-bold tabular-nums">kr {it.price}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Delivery */}
      <div className="flex items-start gap-2 px-3 pt-2.5 text-[13px] text-muted-foreground">
        {order.delivery === "ship" ? <Package className="mt-0.5 h-4 w-4 shrink-0" /> : <MapPin className="mt-0.5 h-4 w-4 shrink-0" />}
        <span className="min-w-0">
          {order.delivery === "ship" ? <>Sendes i posten{address ? <> til <span className="font-semibold text-foreground">{address}</span></> : null}</> : "Hentes hos selgeren"}
        </span>
      </div>

      {/* Sum */}
      <dl className="mx-3 mt-2.5 space-y-1 border-t border-border/70 pt-2.5 text-sm tabular-nums">
        <div className="flex justify-between text-muted-foreground"><dt>{order.items.length === 1 ? "Leken" : `${order.items.length} leker`}</dt><dd>kr {subtotal}</dd></div>
        {order.delivery === "ship" && (
          <div className="flex justify-between text-muted-foreground"><dt>Frakt{weight ? ` (ca. ${weight} kg)` : ""}</dt><dd>kr {order.shipping}</dd></div>
        )}
        <div className="flex justify-between pt-0.5 text-base font-extrabold text-foreground"><dt>Totalt</dt><dd>kr {order.total}</dd></div>
      </dl>

      {/* Answer */}
      <div className="p-3">
        {!answer && !isOwn ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-[12px] font-bold" disabled={busy} onClick={() => onAnswer(false)}>
              Avslå
            </Button>
            <Button className="h-11 rounded-[12px] bg-success font-bold text-success-foreground hover:bg-success/90" disabled={busy} onClick={() => onAnswer(true)}>
              <Check className="mr-1 h-4 w-4" strokeWidth={3} />Godkjenn
            </Button>
          </div>
        ) : !answer && cancelling ? (
          <div className="space-y-2.5">
            <p className="text-sm font-bold">Hvorfor vil du avbryte?</p>
            <div className="flex flex-wrap gap-1.5">
              {CANCEL_REASONS.map((r) => (
                <button key={r} type="button" onClick={() => setReason(r)} aria-pressed={reason === r}
                  className={cn("rounded-[10px] px-3 py-2 text-[13px] font-semibold ring-1 transition-colors",
                    reason === r ? "bg-foreground text-background ring-foreground" : "bg-background text-foreground ring-border")}>
                  {r}
                </button>
              ))}
            </div>
            {reason === "Annet" && (
              <Input autoFocus value={other} onChange={(e) => setOther(e.target.value)} placeholder="Skriv kort hvorfor" className="h-10 rounded-[10px] text-sm" />
            )}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <Button variant="outline" className="h-11 rounded-[12px] font-bold" onClick={() => { setCancelling(false); setReason(null); }}>
                Tilbake
              </Button>
              <Button variant="destructive" className="h-11 rounded-[12px] font-bold" disabled={!reason || busy}
                onClick={() => { if (finalReason) onCancel?.(finalReason); setCancelling(false); }}>
                Avbryt kjøpet
              </Button>
            </div>
          </div>
        ) : !answer ? (
          <div className="space-y-2">
            <p className="rounded-[10px] bg-muted py-2 text-center text-[13px] font-semibold text-muted-foreground">Venter på svar fra selgeren</p>
            {onCancel && (
              <button type="button" onClick={() => setCancelling(true)} className="w-full py-1 text-center text-[13px] font-semibold text-destructive">
                Avbryt kjøpet
              </button>
            )}
          </div>
        ) : status === "cancel" ? (
          <p className="rounded-[10px] bg-muted px-3 py-2 text-[13px] text-muted-foreground">
            {isOwn ? "Du avbrøt kjøpet" : "Kjøperen avbrøt kjøpet"}{answer?.text ? <>: <span className="font-semibold text-foreground">{answer.text.replace(/^Jeg avbryter kjøpet\.\s*Årsak:\s*/i, "")}</span></> : null}
          </p>
        ) : null}
      </div>
    </article>
  );
}
