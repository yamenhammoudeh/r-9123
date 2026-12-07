import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Mascot } from "@/components/fun/Mascot";
import { Icon3D } from "@/components/fun/Icon3D";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SwapOfferDetailDialog from "@/components/SwapOfferDetailDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Clock, Package, Coins, MoreVertical, Trash2, X, Archive, CheckCircle2, ArrowRightLeft, Sparkles, Bell, Check, Timer, HelpCircle, OctagonX } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StopSwapSheet } from "@/components/StopSwapSheet";
import { SwapHelpSheet } from "@/components/SwapHelpSheet";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useUserLocation } from "@/hooks/useUserLocation";

type OfferWithDetails = any;


/** Live countdown to a swap request's deadline, with a thin bar that empties. */
function Countdown({ from, to, mine }: { from: string; to: string; mine: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  const end = new Date(to).getTime();
  const left = end - now;
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), left < 3600_000 ? 1000 : 30_000);
    return () => clearInterval(id);
  }, [left < 3600_000]); // eslint-disable-line react-hooks/exhaustive-deps
  if (left <= 0) return null;
  const total = Math.max(1, end - new Date(from).getTime());
  const share = Math.min(1, left / total);
  const h = Math.floor(left / 3600_000);
  const m = Math.floor((left % 3600_000) / 60_000);
  const sec = Math.floor((left % 60_000) / 1000);
  const d = Math.floor(h / 24);
  const text = d >= 1 ? `${d} d ${h % 24} t` : h >= 1 ? `${h} t ${m} min` : `${m}:${String(sec).padStart(2, "0")}`;
  const urgent = left < 3600_000;
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-[13px]">
        <span className={`inline-flex items-center gap-1.5 font-semibold ${urgent ? "text-[#C8102E]" : "text-foreground"}`}>
          <Timer className="h-4 w-4" strokeWidth={2} />
          {mine ? "Svar innen" : "Går ut om"}
        </span>
        <span className={`font-bold tabular-nums ${urgent ? "text-[#C8102E]" : ""}`} aria-live="off">{text}</span>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-muted shadow-inner">
        <div
          className={`magic-bar relative h-full rounded-full transition-[width] duration-1000 ease-linear ${urgent ? "magic-bar-urgent" : ""}`}
          style={{ width: `${Math.max(share * 100, 4)}%` }}
        >
          {/* Sparkle riding on the tip of the bar */}
          <span aria-hidden="true" className="magic-spark absolute -right-2 top-1/2 -translate-y-1/2 text-[14px] leading-none">✨</span>
        </div>
      </div>
    </div>
  );
}

const OffersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { location: userLocation } = useUserLocation();
  const [sortBy, setSortBy] = useState<'date' | 'type'>('date');
  const [deleteOfferId, setDeleteOfferId] = useState<string | null>(null);
  const [stopFor, setStopFor] = useState<{ offer: any; isSent: boolean; name: string } | null>(null);
  const [helpFor, setHelpFor] = useState<{ step: number; text: string } | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [offerDialogType, setOfferDialogType] = useState<"received" | "sent">("received");

  // Fetch received offers
  const { data: receivedOffers = [] } = useQuery({
    queryKey: ['offers-received', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_user:profiles!offers_from_user_id_fkey(id, full_name, avatar_url, location),
          listings!offers_listing_id_fkey(id, title, images, price)
        `)
        .eq('to_user_id', user!.id)
        .neq('status', 'deleted')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const offersWithItems = await Promise.all(
        (data || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user
  });

  // Fetch sent offers
  const { data: sentOffers = [] } = useQuery({
    queryKey: ['offers-sent', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          to_user:profiles!offers_to_user_id_fkey(id, full_name, avatar_url, location),
          listings!offers_listing_id_fkey(id, title, images, price)
        `)
        .eq('from_user_id', user!.id)
        .neq('status', 'deleted')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const offersWithItems = await Promise.all(
        (data || []).map(async (offer) => {
          const { data: items } = await supabase
            .from('offer_items')
            .select('*, listings(*)')
            .eq('offer_id', offer.id);
          
          return { ...offer, offer_items: items || [] };
        })
      );

      return offersWithItems;
    },
    enabled: !!user
  });

  // Meetings for accepted swaps (to show "Møte lørdag kl. 12" etc.)
  const offerIds = [...receivedOffers, ...sentOffers].map((o: any) => o.id);
  const { data: meetings = [] } = useQuery({
    queryKey: ["offer-meetings", offerIds.join(",")],
    queryFn: async () => {
      if (!offerIds.length) return [];
      const { data, error } = await supabase.from("exchange_meetings" as any).select("offer_id, meeting_date, meeting_time, location_type, status").in("offer_id", offerIds);
      if (error) return [];
      return (data || []) as any[];
    },
    enabled: !!user && offerIds.length > 0,
  });
  const meetingByOffer = new Map<string, any>(meetings.map((m: any) => [m.offer_id, m]));

  // Mark offer as viewed mutation
  const markAsViewedMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from("offers")
        .update({ viewed: true })
        .eq("id", offerId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'deleted' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Slettet!",
        description: "Tilbudet er fjernet",
      });
      setDeleteOfferId(null);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'cancelled' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Avbrutt!",
        description: "Tilbudet er avbrutt",
      });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'archived' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      queryClient.invalidateQueries({ queryKey: ['offers-sent'] });
      toast({
        title: "Arkivert!",
        description: "Tilbudet er arkivert",
      });
    },
  });

  const acceptMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'accepted' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: (_, offerId) => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Godtatt!",
        description: "Tilbudet er godtatt",
      });
      navigate(`/arrange-meeting/${offerId}`);
    },
  });

  const declineMutation = useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from('offers')
        .update({ status: 'rejected' })
        .eq('id', offerId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      queryClient.invalidateQueries({ queryKey: ['offers-received'] });
      toast({
        title: "Avslått",
        description: "Tilbudet er avslått",
      });
    },
  });

  const sortOffers = (offers: OfferWithDetails[]) => {
    if (sortBy === 'date') {
      return [...offers].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else {
      return [...offers].sort((a, b) => 
        a.offer_type.localeCompare(b.offer_type)
      );
    }
  };

  const handleOfferClick = (offer: any, type: "received" | "sent") => {
    setSelectedOffer(offer);
    setOfferDialogType(type);
    if (type === "received" && !offer.viewed) {
      markAsViewedMutation.mutate(offer.id);
    }
    // Scroll to top when opening offer
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getNewOffersCount = (offers: any[]) => {
    return offers?.filter(o => !o.viewed).length || 0;
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; variant: any; className: string }> = {
      pending: { label: 'Venter', variant: 'secondary', className: 'bg-yellow-100 text-yellow-800' },
      accepted: { label: 'Godtatt', variant: 'default', className: 'bg-green-100 text-green-800' },
      rejected: { label: 'Avslått', variant: 'destructive', className: 'bg-red-100 text-red-800' },
      cancelled: { label: 'Avbrutt', variant: 'secondary', className: 'bg-gray-100 text-gray-800' },
      archived: { label: 'Arkivert', variant: 'secondary', className: 'bg-sky-100 text-sky-800' },
    };

    const badge = badges[status] || badges.pending;
    return (
      <Badge variant={badge.variant} className={`text-xs ${badge.className}`}>
        {badge.label}
      </Badge>
    );
  };

  const getOfferTypeIcon = (type: string) => {
    switch (type) {
      case 'swap':
        return <ArrowRightLeft className="h-4 w-4" />;
      case 'coins':
        return <Coins className="h-4 w-4" />;
      case 'free':
        return <Sparkles className="h-4 w-4" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const STATUS: Record<string, { label: string; cls: string }> = {
    pending: { label: "Venter på svar", cls: "bg-[hsl(var(--sun-soft))] text-foreground" },
    accepted: { label: "Godtatt", cls: "bg-[hsl(152_60%_90%)] text-[hsl(152_55%_25%)]" },
    rejected: { label: "Avslått", cls: "bg-muted text-muted-foreground" },
    cancelled: { label: "Avbrutt", cls: "bg-muted text-muted-foreground" },
    archived: { label: "Arkivert", cls: "bg-muted text-muted-foreground" },
  };

  const timeAgo = (iso: string) => {
    const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return "nå";
    if (m < 60) return `${m} min siden`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} t siden`;
    const d = Math.round(h / 24);
    return d === 1 ? "i går" : `${d} dager siden`;
  };

  /** One side of the swap: the toy (or toys, or coins) with a coloured "you give / you get" label. */
  const ToyTile = ({ label, tone, images, title, extra, coins }: { label: string; tone: "give" | "get"; images: string[]; title: string; extra?: number; coins?: number }) => (
    <div className="flex min-w-0 flex-1 flex-col items-center text-center">
      <span className={`mb-2 rounded-[6px] px-2 py-0.5 text-[12px] font-bold ${tone === "give" ? "bg-[hsl(var(--peach-soft))] text-[#B4532A]" : "bg-[hsl(var(--sky-soft))] text-[#0A6FB0]"}`}>
        {label}
      </span>
      <div className="relative aspect-square w-full max-w-[168px]">
        {images[0] ? (
          <>
            {extra && extra > 0 ? (
              <span aria-hidden="true" className="absolute inset-0 translate-x-1.5 -translate-y-1.5 rotate-3 rounded-[10px] bg-card ring-1 ring-border" />
            ) : null}
            <img src={images[0]} alt="" className="relative h-full w-full rounded-[10px] bg-card object-cover shadow-[0_8px_20px_-10px_rgba(16,24,48,0.35)] ring-1 ring-black/5" />
            {extra && extra > 0 ? (
              <span className="absolute -bottom-2 -right-2 grid h-8 min-w-8 place-items-center rounded-full bg-foreground px-2 text-xs font-extrabold text-background shadow">+{extra}</span>
            ) : null}
          </>
        ) : coins ? (
          <div className="grid h-full w-full place-items-center rounded-[10px] bg-[hsl(var(--sun-soft))]">
            <div className="flex flex-col items-center gap-1">
              <Icon3D name="coin" size={56} />
              <span className="text-lg font-extrabold">{coins} mynter</span>
            </div>
          </div>
        ) : (
          <div className="grid h-full w-full place-items-center rounded-[10px] border-2 border-dashed border-border bg-card px-3">
            <Package className="h-9 w-9 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="mt-2 line-clamp-2 w-full max-w-[168px] text-[14px] font-bold leading-snug">{title}</p>
    </div>
  );

  type Stage = { step: 1 | 2 | 3 | 4; mine: boolean; section: "turn" | "meeting" | "waiting" | "done"; text: string; tone: "turn" | "wait" | "good" | "off" };
  const STEPS = ["Sendt", "Svar", "Møte", "Byttet"];

  /** Where is this swap, and who has to do something next? */
  const stageOf = (offer: any, isSent: boolean): Stage => {
    const other = (isSent ? offer.to_user : offer.from_user)?.full_name?.split(" ")[0] || "den andre";
    const expired = offer.status === "pending" && offer.expires_at && new Date(offer.expires_at) < new Date();
    const meeting = meetingByOffer.get(offer.id);
    if (offer.status === "rejected") return { step: 2, mine: false, section: "done", text: isSent ? `${other} sa nei takk denne gangen` : "Du sa nei takk", tone: "off" };
    if (offer.status === "cancelled") return { step: 1, mine: false, section: "done", text: "Forslaget ble trukket tilbake", tone: "off" };
    if (expired) return { step: 1, mine: false, section: "done", text: "Forslaget gikk ut på tid", tone: "off" };
    if (offer.status === "pending")
      return isSent
        ? { step: 1, mine: false, section: "waiting", text: `Venter på at ${other} svarer`, tone: "wait" }
        : { step: 1, mine: true, section: "turn", text: `Din tur: vil du bytte med ${other}?`, tone: "turn" };
    if (offer.status === "accepted" || offer.status === "confirmed") {
      if (!meeting) return { step: 2, mine: true, section: "turn", text: "Din tur: avtal tid og sted", tone: "turn" };
      const when = meeting.meeting_date ? new Date(`${meeting.meeting_date}T${meeting.meeting_time || "12:00"}`) : null;
      if (meeting.location_type === "post") return { step: 3, mine: false, section: "meeting", text: "Sendes i posten", tone: "good" };
      if (when && when.getTime() < Date.now() - 3 * 3600 * 1000) return { step: 4, mine: false, section: "done", text: "Byttet – husk å gi en stjerne", tone: "good" };
      const label = when ? when.toLocaleDateString("nb-NO", { weekday: "long", day: "numeric", month: "long" }) + (meeting.meeting_time ? ` kl. ${String(meeting.meeting_time).slice(0, 5)}` : "") : "snart";
      return { step: 3, mine: false, section: "meeting", text: `Møte ${label}`, tone: "good" };
    }
    return { step: 1, mine: false, section: "done", text: "Arkivert", tone: "off" };
  };

  const Tracker = ({ step, tone }: { step: number; tone: Stage["tone"] }) => (
    <ol className="mt-4 flex items-center" aria-label={`Steg ${step} av 4`}>
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < step || (n === step && tone === "good");
        const now = n === step && tone !== "good" && tone !== "off";
        return (
          <li key={label} className="flex flex-1 flex-col items-center gap-1 text-center">
            <div className="flex w-full items-center">
              <span className={`h-1 flex-1 rounded-full ${i === 0 ? "opacity-0" : n <= step ? "bg-primary" : "bg-border"}`} />
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${done ? "bg-primary text-primary-foreground" : now ? "bg-secondary text-secondary-foreground ring-4 ring-secondary/40" : "bg-muted text-muted-foreground"}`}
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : n}
              </span>
              <span className={`h-1 flex-1 rounded-full ${i === STEPS.length - 1 ? "opacity-0" : n < step ? "bg-primary" : "bg-border"}`} />
            </div>
            <span className={`text-[11px] ${now ? "font-extrabold" : "font-medium text-muted-foreground"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );

  const OfferCard = ({ offer, isSent }: { offer: OfferWithDetails; isSent: boolean }) => {
    const stage = stageOf(offer, isSent);
    const profile = isSent ? offer.to_user : offer.from_user;
    const isExpired = offer.expires_at && new Date(offer.expires_at) < new Date();
    const isPending = offer.status === "pending" && !isExpired;
    const isNew = !isSent && !offer.viewed;
    const status = isExpired && offer.status === "pending" ? { label: "Utløpt", cls: "bg-muted text-muted-foreground" } : STATUS[offer.status] || STATUS.pending;

    // Their toys in the offer vs. the toy the offer is about.
    const offeredToys = (offer.offer_items || []).map((it: any) => it.listings).filter(Boolean);
    const offeredImages = offeredToys.map((l: any) => l.images?.[0]).filter(Boolean);
    const offeredTitle = offeredToys.length > 1 ? `${offeredToys[0].title} + ${offeredToys.length - 1}` : offeredToys[0]?.title || (offer.coin_amount ? `${offer.coin_amount} mynter` : "Tilbud");
    const target = { images: offer.listings?.images || [], title: offer.listings?.title || "Leke" };
    const offeredCoins = !offeredToys.length && offer.coin_amount > 0 ? offer.coin_amount : 0;
    const offered = { images: offeredImages, title: offeredToys.length ? offeredTitle : offeredCoins ? "Betaler med mynter" : "Ingen leke valgt ennå", extra: offeredToys.length - 1, coins: offeredCoins };
    const give = isSent ? offered : { ...target, extra: 0, coins: 0 };
    const get = isSent ? { ...target, extra: 0, coins: 0 } : offered;
    const first = profile?.full_name?.split(" ")[0] || "Noen";
    const canStop = isPending || ((offer.status === "accepted" || offer.status === "confirmed") && stage.section !== "done");

    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        onClick={() => handleOfferClick(offer, isSent ? "sent" : "received")}
        className={`relative cursor-pointer rounded-[16px] bg-card p-4 shadow-[0_2px_10px_hsl(var(--foreground)/0.06)] ring-1 transition-shadow active:scale-[0.99] ${isNew ? "ring-2 ring-primary" : "ring-border/60"}`}
      >
        {/* Who + status */}
        <header className="mb-3 flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={profile?.avatar_url} />
            <AvatarFallback className="bg-[hsl(var(--sky-soft))] font-bold text-foreground">{first[0]}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-extrabold">
              {isSent ? `Til ${first}` : first}
              {isNew && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-primary-foreground">Ny</span>}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {timeAgo(offer.created_at)}{profile?.location ? ` · ${profile.location}` : ""}
            </p>
          </div>
          <button
            type="button"
            aria-label="Hjelp: hva skal jeg gjøre?"
            onClick={(e) => { e.stopPropagation(); setHelpFor({ step: stage.step, text: stage.text }); }}
            className="flex h-9 items-center gap-1 rounded-[8px] bg-muted px-2.5 text-xs font-bold active:scale-95"
          >
            <HelpCircle className="h-4 w-4" /> Hjelp
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button size="icon" variant="ghost" aria-label="Flere valg" className="-mr-2 h-10 w-10 rounded-full">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              {canStop && (
                <>
                  <DropdownMenuItem onClick={() => setStopFor({ offer, isSent, name: first })} className="text-destructive focus:text-destructive">
                    <OctagonX className="mr-2 h-4 w-4" /> Stopp byttet
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => archiveMutation.mutate(offer.id)}>
                <Archive className="mr-2 h-4 w-4" /> Arkiver
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDeleteOfferId(offer.id)} className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 h-4 w-4" /> Slett
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* The swap: you give ⇄ you get */}
        <div className="relative flex items-start gap-2 rounded-[12px] bg-muted/60 px-3 pb-3 pt-3">
          <ToyTile label="Du gir" tone="give" images={give.images} title={give.title} extra={give.extra} coins={give.coins} />
          <div className="mt-[calc(28px+min(84px,18vw))] -translate-y-1/2 shrink-0">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_4px_10px_-4px_rgba(16,24,48,0.35)] ring-4 ring-card">
              <ArrowRightLeft className="h-5 w-5" strokeWidth={2.5} />
            </div>
          </div>
          <ToyTile label="Du får" tone="get" images={get.images} title={get.title} extra={get.extra} coins={get.coins} />
        </div>

        {offer.coin_amount > 0 && offeredToys.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--sun-soft))] px-3 py-1 text-xs font-bold">
            <Icon3D name="coin" size={16} /> {isSent ? "Du legger til" : "Pluss"} {offer.coin_amount} mynter
          </p>
        )}

        {offer.message && (
          <p className="mt-3 line-clamp-2 rounded-[10px] bg-muted px-3 py-2 text-sm text-muted-foreground">«{offer.message}»</p>
        )}

        {/* What happens now – in one sentence, with a 4-step track */}
        <div
          className={`${stage.mine ? "turn-banner" : ""} mt-4 flex items-center gap-3 rounded-[12px] px-4 py-3 ${stage.tone === "turn" ? "bg-[hsl(var(--sun-soft))]" : stage.tone === "good" ? "bg-[hsl(152_60%_92%)]" : stage.tone === "wait" ? "bg-[hsl(var(--sky-soft))]" : "bg-muted"}`}
        >
          <motion.span
            className="shrink-0"
            animate={stage.mine ? { rotate: [0, 18, -8, 18, 0] } : {}}
            transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.6 }}
          >
            <Icon3D name={stage.tone === "turn" ? "wave" : stage.tone === "good" ? (stage.step === 4 ? "party" : "handshake") : stage.tone === "wait" ? "package" : "smile"} size={30} />
          </motion.span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-foreground/60">{stage.mine ? "Din tur" : stage.tone === "wait" ? "Venter" : stage.section === "meeting" ? "Avtalt" : "Status"}</p>
            <p className="text-[15px] font-extrabold leading-snug">{stage.text}</p>
          </div>
        </div>
        {isPending && offer.expires_at && <Countdown from={offer.created_at} to={offer.expires_at} mine={!isSent} />}
        <Tracker step={stage.step} tone={stage.tone} />

        {/* One clear next step */}
        {!isSent && isPending ? (
          <div className="mt-4 grid grid-cols-[1fr_1.5fr] gap-2" onClick={(e) => e.stopPropagation()}>
            <Button variant="outline" onClick={() => declineMutation.mutate(offer.id)} disabled={declineMutation.isPending} className="h-12 rounded-[10px] border-2 font-bold">
              Nei takk
            </Button>
            <Button onClick={() => acceptMutation.mutate(offer.id)} disabled={acceptMutation.isPending} className="cta-glow relative h-12 rounded-[10px] text-base font-extrabold">
              Godta byttet
              <span aria-hidden="true" className="cta-hand absolute -bottom-3 right-3 text-2xl">👆</span>
            </Button>
          </div>
        ) : (offer.status === "accepted" || offer.status === "confirmed") && !meetingByOffer.get(offer.id) ? (
          <Button onClick={(e) => { e.stopPropagation(); navigate(`/arrange-meeting/${offer.id}`); }} className="cta-glow relative mt-4 h-12 w-full rounded-[10px] text-base font-extrabold">
            <Icon3D name="handshake" size={24} className="mr-2" /> Avtal møte
            <span aria-hidden="true" className="cta-hand absolute -bottom-3 right-6 text-2xl">👆</span>
          </Button>
        ) : null}
        {canStop && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setStopFor({ offer, isSent, name: first }); }}
            className="mt-2 w-full py-2 text-center text-sm font-semibold text-muted-foreground underline-offset-2 hover:underline"
          >
            Kan ikke likevel? Stopp byttet
          </button>
        )}
      </motion.article>
    );
  };

  const EmptyState = ({ type }: { type: 'received' | 'sent' }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center py-12"
    >
      <div className="mx-auto mb-3 grid h-40 w-40 place-items-center rounded-full bg-[hsl(var(--sky-soft))]">
        <Mascot size={120} mood={type === 'received' ? "happy" : "wave"} />
      </div>
      <h3 className="text-xl font-extrabold mb-2">
        {type === 'received' ? 'Ingen har spurt ennå' : 'Du har ikke sendt noe ennå'}
      </h3>
      <p className="text-sm text-muted-foreground mb-5 max-w-xs mx-auto">
        {type === 'received'
          ? 'Legg ut flere leker, så får du flere bytteforslag!'
          : 'Finn en leke du liker og trykk «Bytt». Det tar bare et øyeblikk!'}
      </p>
      <Button onClick={() => navigate(type === 'received' ? '/add' : '/')} className="h-12 rounded-full px-6 font-extrabold">
        <Icon3D name={type === 'received' ? "camera" : "search"} size={24} className="mr-1.5" />
        {type === 'received' ? 'Legg ut en leke' : 'Finn leker'}
      </Button>
    </motion.div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-extrabold mb-2">Logg inn først</h2>
            <p className="text-muted-foreground mb-4">Du må være logget inn for å se forslag</p>
            <Button onClick={() => navigate('/auth')}>
              Logg inn
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeReceived = receivedOffers.filter(o => o.status !== 'archived');
  const activeSent = sentOffers.filter(o => o.status !== 'archived');
  const sortedReceived = sortOffers(activeReceived);
  const sortedSent = sortOffers(activeSent);

  const all = [
    ...sortedReceived.map((o: any) => ({ offer: o, isSent: false })),
    ...sortedSent.map((o: any) => ({ offer: o, isSent: true })),
  ].map((x) => ({ ...x, stage: stageOf(x.offer, x.isSent) }));
  const SECTIONS: { key: Stage["section"]; title: string; icon: any; hint: string }[] = [
    { key: "turn", title: "Din tur", icon: "wave", hint: "Disse venter på deg" },
    { key: "meeting", title: "Avtalte møter", icon: "handshake", hint: "Husk tid og sted" },
    { key: "waiting", title: "Venter på andre", icon: "package", hint: "Vi sier fra når de svarer" },
    { key: "done", title: "Ferdig", icon: "star", hint: "Tidligere bytter" },
  ];
  const turnCount = all.filter((x) => x.stage.section === "turn").length;

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="app-header sticky top-0 z-10">
        <div className="container px-4 pt-3 pb-3">
          <div className="flex items-center justify-between min-h-11 gap-2">
            <h1 className="text-[30px] leading-none font-extrabold tracking-tight">Bytter</h1>
            {/* Facebook-style bell: red bubble with the number, tap to see what it is about */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={turnCount ? `${turnCount} bytter venter på deg` : "Ingen varsler"}
                  className="relative grid h-12 w-12 place-items-center rounded-full bg-muted active:scale-90"
                >
                  <motion.span
                    animate={turnCount ? { rotate: [0, -16, 14, -10, 6, 0] } : {}}
                    transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 4 }}
                    className="grid place-items-center"
                  >
                    <Bell className="h-6 w-6" strokeWidth={2.25} />
                  </motion.span>
                  {turnCount > 0 && (
                    <motion.span
                      key={turnCount}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 15 }}
                      className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-[#E41E3F] px-1.5 text-[13px] font-bold leading-none text-white ring-2 ring-background tabular-nums"
                    >
                      {turnCount > 9 ? "9+" : turnCount}
                    </motion.span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[min(92vw,360px)] rounded-2xl p-0 shadow-xl">
                <div className="border-b px-4 py-3">
                  <p className="text-lg font-extrabold">Varsler</p>
                  <p className="text-xs text-muted-foreground">{turnCount ? "Disse venter på deg" : "Ingenting venter på deg nå"}</p>
                </div>
                <ul className="max-h-[60vh] overflow-y-auto py-1">
                  {all.filter((x) => x.stage.section === "turn" || x.stage.section === "meeting").map(({ offer, isSent, stage }) => {
                    const other = isSent ? offer.to_user : offer.from_user;
                    const img = offer.listings?.images?.[0];
                    return (
                      <li key={offer.id}>
                        <button
                          type="button"
                          onClick={() => document.getElementById(`offer-${offer.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted active:bg-muted"
                        >
                          <span className="relative shrink-0">
                            <Avatar className="h-12 w-12">
                              <AvatarImage src={other?.avatar_url || undefined} />
                              <AvatarFallback className="bg-[hsl(var(--sky-soft))] font-bold">{other?.full_name?.[0] || "?"}</AvatarFallback>
                            </Avatar>
                            {img && <img src={img} alt="" className="absolute -bottom-1 -right-1 h-6 w-6 rounded-md object-cover ring-2 ring-background" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-sm font-semibold leading-snug">{stage.text}</span>
                            <span className="block truncate text-xs text-muted-foreground">{offer.listings?.title || "Leke"}</span>
                          </span>
                          {stage.section === "turn" && <span className="h-3 w-3 shrink-0 rounded-full bg-[#0A9FE0]" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                  {!all.some((x) => x.stage.section === "turn" || x.stage.section === "meeting") && (
                    <li className="px-4 py-6 text-center text-sm text-muted-foreground">Ingen nye varsler 🎉</li>
                  )}
                </ul>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </header>

      <div className="container px-4 py-2">
        {all.length === 0 ? (
          <EmptyState type="sent" />
        ) : (
          SECTIONS.map((sec) => {
            const items = all.filter((x) => x.stage.section === sec.key);
            if (!items.length) return null;
            return (
              <section key={sec.key} className="mt-4">
                <div className="mb-2 flex items-center gap-2">
                  <Icon3D name={sec.icon} size={26} />
                  <h2 className="text-xl font-extrabold">{sec.title}</h2>
                  <span className="rounded-full bg-muted px-2 text-sm font-bold tabular-nums">{items.length}</span>
                </div>
                <p className="-mt-1 mb-3 text-sm text-muted-foreground">{sec.hint}</p>
                <div className="space-y-4">
                  {items.map(({ offer, isSent }) => (
                    <div key={offer.id} id={`offer-${offer.id}`} className="scroll-mt-24">
                      <OfferCard offer={offer} isSent={isSent} />
                    </div>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      {stopFor && (
        <StopSwapSheet open={!!stopFor} onOpenChange={(o) => !o && setStopFor(null)} offer={stopFor.offer} isSent={stopFor.isSent} otherName={stopFor.name} />
      )}
      {helpFor && <SwapHelpSheet open={!!helpFor} onOpenChange={(o) => !o && setHelpFor(null)} step={helpFor.step} nextText={helpFor.text} />}
      <AlertDialog open={!!deleteOfferId} onOpenChange={() => setDeleteOfferId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette forslag?</AlertDialogTitle>
            <AlertDialogDescription>
              Dette vil permanent fjerne forslaget. Handlingen kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteOfferId && deleteMutation.mutate(deleteOfferId)}>
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SwapOfferDetailDialog
        open={!!selectedOffer}
        onOpenChange={(open) => !open && setSelectedOffer(null)}
        offer={selectedOffer}
        type={offerDialogType}
      />
    </div>
  );
};

export default OffersPage;
