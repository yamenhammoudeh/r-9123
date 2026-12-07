import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Home, School, MapPin, Calendar as CalendarIcon, Clock, Package, Check, Handshake, MessageCircle } from "lucide-react";
import { nb } from "date-fns/locale";
import { addDays, isSameDay, isWeekend } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";
import { openConversation } from "@/lib/chat";

type LocationType = 'home' | 'school' | 'meeting' | 'custom' | 'post';

const SCHOOL_SLOTS = {
  before: { label: "Før skolen", hint: "Ved inngangen om morgenen", time: "08:00", emoji: "🌅" },
  break: { label: "I storefri", hint: "Ute i skolegården", time: "11:30", emoji: "⚽" },
  after: { label: "Etter skolen", hint: "Når skoledagen er ferdig", time: "14:00", emoji: "🎒" },
} as const;

const normSchool = (s?: string | null) => (s || "").toLowerCase().replace(/\s+/g, " ").replace(/ skole$/, "").trim();
function sameSchool(a?: string | null, b?: string | null) {
  const x = normSchool(a), y = normSchool(b);
  return !!x && x === y;
}
function nextSchoolDay() {
  let d = new Date();
  // After 14:00 it is too late for today.
  if (d.getHours() >= 14) d = addDays(d, 1);
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}

export default function ArrangeMeetingPage() {
  const { offerId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [locationType, setLocationType] = useState<LocationType>('home');
  const [customLocation, setCustomLocation] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState('15:30');
  const [sendByPost, setSendByPost] = useState(false);
  const [shippingNote, setShippingNote] = useState('');
  const [step, setStep] = useState(1);
  // Both children go to the same school: bring the toys in the school bag and swap there.
  const [atSchool, setAtSchool] = useState(false);
  const [schoolSlot, setSchoolSlot] = useState<"before" | "break" | "after">("break");

  // Fetch offer details
  const { data: offer, isLoading } = useQuery({
    queryKey: ['offer', offerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          from_profile:profiles!offers_from_user_id_fkey(id, full_name, location, school_name, home_address, school_address, meeting_address),
          to_profile:profiles!offers_to_user_id_fkey(id, full_name, location, school_name, home_address, school_address, meeting_address),
          listing:listings!offers_listing_id_fkey(id, title)
        `)
        .eq('id', offerId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!offerId,
  });

  // Start on the first place that actually exists for the other child.
  useEffect(() => {
    if (!offer) return;
    const other = user?.id === offer.from_user_id ? offer.to_profile : offer.from_profile;
    const me = user?.id === offer.from_user_id ? offer.from_profile : offer.to_profile;
    if (sameSchool(me?.school_name, other?.school_name)) {
      setAtSchool(true);
      setSelectedDate(nextSchoolDay());
      setSelectedTime(SCHOOL_SLOTS.break.time);
    }
    setLocationType(other?.home_address ? "home" : other?.school_address ? "school" : other?.meeting_address ? "meeting" : "custom");
  }, [offer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Create or update meeting mutation
  const createMeetingMutation = useMutation({
    mutationFn: async () => {
      if (!sendByPost && (!selectedDate || !selectedTime)) {
        throw new Error('Velg dag og klokkeslett for møtet');
      }

      if (!atSchool && !sendByPost && locationType === 'custom' && !customLocation.trim()) {
        throw new Error('Skriv hvor dere skal møtes');
      }

      const meetingData = {
        offer_id: offerId,
        location_type: sendByPost ? 'post' : atSchool ? 'school' : locationType,
        custom_location: atSchool ? `${schoolName} – ${SCHOOL_SLOTS[schoolSlot].label.toLowerCase()}` : locationType === 'custom' ? customLocation : null,
        meeting_date: !sendByPost ? format(selectedDate!, 'yyyy-MM-dd') : null,
        meeting_time: !sendByPost ? selectedTime : null,
        shipping_note: sendByPost ? shippingNote : null,
        status: 'confirmed',
      };

      const { data, error } = await supabase
        .from('exchange_meetings')
        .insert(meetingData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      // The chat between the two children about this toy
      const otherId = user?.id === offer?.from_user_id ? offer?.to_user_id : offer?.from_user_id;
      let conversationId: string | null = null;
      try {
        if (offer?.listing_id && otherId) conversationId = await openConversation(offer.listing_id, otherId);
      } catch (e) {
        console.error("Could not open chat", e);
      }

      // Send automatic message with meeting details
      if (conversationId) {
        let messageContent = '';
        if (atSchool) {
          messageContent = `🏫 Vi bytter på skolen!\n📍 ${schoolName}\n📅 ${format(selectedDate!, 'EEEE d. MMMM', { locale: nb })}, ${SCHOOL_SLOTS[schoolSlot].label.toLowerCase()}\n🎒 Husk å legge leken i sekken kvelden før.`;
        } else if (sendByPost) {
          messageContent = `📦 Byttet sendes i posten.${shippingNote ? `\nMelding: ${shippingNote}` : ''}`;
        } else {
          const place = placeLabel();
          messageContent = `✅ Møte avtalt!\n📍 ${place}\n📅 ${format(selectedDate!, 'EEEE d. MMMM', { locale: nb })}\n⏰ kl. ${selectedTime}`;
        }

        await supabase.from('messages').insert({
          conversation_id: conversationId,
          sender_id: user?.id,
          content: messageContent,
        });

        // Send notification to other user
        const otherUserId = user?.id === offer?.from_user_id ? offer?.to_user_id : offer?.from_user_id;
        await supabase.from('notifications').insert({
          user_id: otherUserId,
          type: 'meeting_arranged',
          title: 'Møte avtalt',
          message: `${user?.id === offer?.from_user_id ? offer?.from_profile?.full_name : offer?.to_profile?.full_name} har avtalt tid og sted for byttet`,
          link_url: `/messages/${conversationId}`,
        });
      }

      queryClient.invalidateQueries({ queryKey: ['offer', offerId] });
      queryClient.invalidateQueries({ queryKey: ['pending-offers-count'] });
      toast({ title: 'Byttet er avtalt' });
      
      if (conversationId) {
        navigate(`/messages/${conversationId}`);
      } else {
        navigate('/offers');
      }
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Noe gikk galt', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  /** Human words for the chosen place (used in the summary and the chat message). */
  function placeLabel() {
    const other = user?.id === offer?.from_user_id ? offer?.to_profile : offer?.from_profile;
    const first = other?.full_name?.split(" ")[0] || "den andre";
    if (locationType === "home") return `Hjemme hos ${first}: ${other?.home_address || other?.location || ""}`;
    if (locationType === "school") return `Skolen til ${first}: ${other?.school_address || other?.school_name || ""}`;
    if (locationType === "meeting") return `Møtestedet til ${first}: ${other?.meeting_address || ""}`;
    return customLocation;
  }

  const [openingChat, setOpeningChat] = useState(false);
  const handleChatClick = async () => {
    const otherId = user?.id === offer?.from_user_id ? offer?.to_user_id : offer?.from_user_id;
    if (!offer?.listing_id || !otherId) return;
    setOpeningChat(true);
    try {
      const id = await openConversation(offer.listing_id, otherId);
      navigate(`/messages/${id}`);
    } catch (e) {
      toast({ title: "Kunne ikke åpne chatten", description: e instanceof Error ? e.message : "Prøv igjen", variant: "destructive" });
    } finally {
      setOpeningChat(false);
    }
  };

  if (isLoading) {
    return <div className="p-6 text-muted-foreground">Laster …</div>;
  }

  if (!offer) {
    return <div className="p-6">Fant ikke byttet</div>;
  }

  const otherUser = user?.id === offer.from_user_id ? offer.to_profile : offer.from_profile;
  const me = user?.id === offer.from_user_id ? offer.from_profile : offer.to_profile;
  const otherFirst = otherUser?.full_name?.split(" ")[0] || "den andre";
  const bothAtSchool = sameSchool(me?.school_name, otherUser?.school_name);
  const schoolName = otherUser?.school_name || me?.school_name || "skolen";
  const schoolDays = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)).filter((d) => !isWeekend(d)).slice(0, 6);

  const PLACES: { type: LocationType; icon: typeof Home; title: string; sub?: string | null }[] = [
    ...(otherUser?.home_address ? [{ type: "home" as const, icon: Home, title: `Hjemme hos ${otherFirst}`, sub: otherUser.home_address }] : []),
    ...(otherUser?.school_address ? [{ type: "school" as const, icon: School, title: `Skolen til ${otherFirst}`, sub: otherUser.school_address }] : []),
    ...(otherUser?.meeting_address ? [{ type: "meeting" as const, icon: MapPin, title: `Møtestedet til ${otherFirst}`, sub: otherUser.meeting_address }] : []),
    { type: "custom", icon: MapPin, title: "Et annet sted", sub: "Skriv inn adresse" },
  ];
  const STEPS = atSchool ? ["Hvordan", "Når", "Sjekk"] : sendByPost ? ["Hvordan", "Pakken", "Sjekk"] : ["Hvordan", "Hvor", "Når", "Sjekk"];
  const last = STEPS.length;
  const canNext =
    step === 1 ||
    (atSchool && step === 2 && !!selectedDate) ||
    (!atSchool && !sendByPost && step === 2 && (locationType !== "custom" || customLocation.trim().length > 2)) ||
    (!atSchool && sendByPost && step === 2) ||
    (!atSchool && !sendByPost && step === 3 && !!selectedDate && !!selectedTime);
  const pick = (mode: "school" | "meet" | "post") => {
    setAtSchool(mode === "school");
    setSendByPost(mode === "post");
    if (mode === "school") {
      if (!selectedDate || isWeekend(selectedDate)) setSelectedDate(nextSchoolDay());
      setSelectedTime(SCHOOL_SLOTS[schoolSlot].time);
    }
  };
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));
  const TIMES = ["12:00", "14:00", "15:30", "17:00", "18:00"];

  const Choice = ({ active, onClick, icon: Icon, title, sub }: { active: boolean; onClick: () => void; icon: typeof Home; title: string; sub?: string | null }) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex w-full items-center gap-3 rounded-[12px] border-2 bg-card p-4 text-left transition-colors",
        active ? "border-primary bg-primary/5" : "border-border hover:border-primary/40",
      )}
    >
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-[10px]", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        {sub && <span className="block truncate text-sm text-muted-foreground">{sub}</span>}
      </span>
      {active && <Check className="h-5 w-5 shrink-0 text-primary" strokeWidth={3} />}
    </button>
  );

  return (
    <div className="min-h-screen bg-background pb-[calc(var(--app-nav-space,0px)+96px)]">
      {/* Header with step progress */}
      <div className="app-header sticky top-0 z-10 px-3 pb-3 pt-2">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Tilbake"
            className="app-header-btn h-11 w-11 rounded-full bg-transparent"
            onClick={() => (step > 1 ? setStep(step - 1) : navigate(-1))}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold leading-tight">Avtal byttet</h1>
            <p className="app-header-muted text-xs">Steg {step} av {last} · {STEPS[step - 1]}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5 px-1" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i < step ? "bg-primary" : "bg-border")} />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4 pt-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${step}-${sendByPost}-${atSchool}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-3"
          >
            {step === 1 && (
              <>
                <h2 className="text-2xl font-extrabold">Hvordan vil dere bytte?</h2>
                <p className="text-muted-foreground">
                  Byttet av <span className="font-semibold text-foreground">{offer.listing?.title}</span> med <span className="font-semibold text-foreground">{otherFirst}</span> er godtatt.
                </p>
                {bothAtSchool && (
                  <button
                    type="button"
                    onClick={() => pick("school")}
                    aria-pressed={atSchool}
                    className={cn(
                      "relative flex w-full items-center gap-3 overflow-hidden rounded-[12px] border-2 p-4 text-left transition-colors",
                      atSchool ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40",
                    )}
                  >
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[12px] bg-[hsl(var(--sun-soft))] text-3xl" aria-hidden="true">🏫</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="font-bold">På skolen</span>
                        <span className="rounded-full bg-[#21D07C]/15 px-2 py-0.5 text-[11px] font-bold text-[#0f8a4e]">Enklest</span>
                      </span>
                      <span className="block text-sm text-muted-foreground">Dere går begge på {schoolName}. Ta leken med i sekken.</span>
                    </span>
                    {atSchool && <Check className="h-5 w-5 shrink-0 text-primary" strokeWidth={3} />}
                  </button>
                )}
                <Choice active={!sendByPost && !atSchool} onClick={() => pick("meet")} icon={Handshake} title="Vi møtes et sted" sub="Hjemme, på lekeplassen eller et annet sted" />
                <Choice active={sendByPost} onClick={() => pick("post")} icon={Package} title="Send i posten" sub="Hvis leken tåler å sendes" />
              </>
            )}

            {step === 2 && atSchool && (
              <>
                <h2 className="text-2xl font-extrabold">Hvilken skoledag?</h2>
                <p className="text-muted-foreground">Dere bytter på {schoolName}.</p>
                <div className="grid grid-cols-3 gap-2">
                  {schoolDays.map((d) => {
                    const active = !!selectedDate && isSameDay(selectedDate, d);
                    return (
                      <button key={d.toISOString()} type="button" onClick={() => setSelectedDate(d)}
                        className={cn("flex h-[68px] flex-col items-center justify-center rounded-[10px] border-2 transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>
                        <span className="text-xs font-semibold capitalize">{isSameDay(d, new Date()) ? "I dag" : isSameDay(d, addDays(new Date(), 1)) ? "I morgen" : format(d, "EEEE", { locale: nb })}</span>
                        <span className="text-lg font-extrabold tabular-nums">{format(d, "d. MMM", { locale: nb })}</span>
                      </button>
                    );
                  })}
                </div>
                <Label className="pt-2 text-sm font-bold">Når på dagen?</Label>
                <div className="grid gap-2">
                  {(Object.keys(SCHOOL_SLOTS) as (keyof typeof SCHOOL_SLOTS)[]).map((k) => (
                    <button key={k} type="button" onClick={() => { setSchoolSlot(k); setSelectedTime(SCHOOL_SLOTS[k].time); }}
                      className={cn("flex items-center gap-3 rounded-[10px] border-2 px-4 py-3 text-left transition-colors", schoolSlot === k ? "border-primary bg-primary/5" : "border-border bg-card")}>
                      <span className="text-2xl" aria-hidden="true">{SCHOOL_SLOTS[k].emoji}</span>
                      <span className="flex-1">
                        <span className="block font-bold">{SCHOOL_SLOTS[k].label}</span>
                        <span className="block text-sm text-muted-foreground">{SCHOOL_SLOTS[k].hint}</span>
                      </span>
                      {schoolSlot === k && <Check className="h-5 w-5 text-primary" strokeWidth={3} />}
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 2 && !sendByPost && !atSchool && (
              <>
                <h2 className="text-2xl font-extrabold">Hvor møtes dere?</h2>
                {PLACES.map((p) => (
                  <Choice key={p.type} active={locationType === p.type} onClick={() => setLocationType(p.type)} icon={p.icon} title={p.title} sub={p.type === "custom" && customLocation ? customLocation : p.sub} />
                ))}
                {locationType === "custom" && (
                  <GooglePlacesAutocomplete value={customLocation} onChange={setCustomLocation} placeholder="Adresse eller sted, f.eks. lekeplassen" className="h-12 rounded-[10px] bg-card" />
                )}
              </>
            )}

            {step === 2 && sendByPost && !atSchool && (
              <>
                <h2 className="text-2xl font-extrabold">Melding om pakken</h2>
                <p className="text-muted-foreground">Skriv gjerne når dere sender, og hvordan. Dette er valgfritt.</p>
                <Textarea placeholder="F.eks. Jeg sender i morgen med Posten" value={shippingNote} onChange={(e) => setShippingNote(e.target.value)} className="rounded-[10px] bg-card text-base" rows={4} />
              </>
            )}

            {step === 3 && !sendByPost && !atSchool && (
              <>
                <h2 className="text-2xl font-extrabold">Når passer det?</h2>
                <Label className="text-sm font-bold">Dag</Label>
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                  {days.map((d, i) => {
                    const active = !!selectedDate && isSameDay(selectedDate, d);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedDate(d)}
                        className={cn("flex h-[72px] w-16 shrink-0 flex-col items-center justify-center rounded-[10px] border-2 transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}
                      >
                        <span className="text-xs font-semibold capitalize">{i === 0 ? "I dag" : i === 1 ? "I morgen" : format(d, "EEE", { locale: nb })}</span>
                        <span className="text-xl font-extrabold tabular-nums">{format(d, "d")}</span>
                      </button>
                    );
                  })}
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" className="flex h-[72px] w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-border bg-card text-muted-foreground">
                        <CalendarIcon className="h-5 w-5" />
                        <span className="text-xs font-semibold">Annen</span>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar mode="single" locale={nb} selected={selectedDate} onSelect={setSelectedDate} disabled={(date) => date < addDays(new Date(), -1)} initialFocus className="pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                </div>
                {selectedDate && <p className="text-sm text-muted-foreground">Valgt: <span className="font-semibold capitalize text-foreground">{format(selectedDate, "EEEE d. MMMM", { locale: nb })}</span></p>}

                <Label className="pt-2 text-sm font-bold">Klokkeslett</Label>
                <div className="flex flex-wrap gap-2">
                  {TIMES.map((t) => (
                    <button key={t} type="button" onClick={() => setSelectedTime(t)} className={cn("h-11 rounded-[10px] border-2 px-4 font-bold tabular-nums transition-colors", selectedTime === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>
                      {t}
                    </button>
                  ))}
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input type="time" value={selectedTime} onChange={(e) => setSelectedTime(e.target.value)} aria-label="Velg eget klokkeslett" className="h-11 w-[120px] rounded-[10px] border-2 pl-9 font-bold" />
                  </div>
                </div>
              </>
            )}

            {step === last && (
              <>
                <h2 className="text-2xl font-extrabold">Ser det riktig ut?</h2>
                <div className="divide-y rounded-[12px] border bg-card">
                  <div className="flex items-center gap-3 p-4">
                    {atSchool ? <School className="h-5 w-5 text-muted-foreground" /> : sendByPost ? <Package className="h-5 w-5 text-muted-foreground" /> : <Handshake className="h-5 w-5 text-muted-foreground" />}
                    <span className="font-semibold">{atSchool ? `På ${schoolName}` : sendByPost ? "Sendes i posten" : `Dere møtes, ${otherFirst} og du`}</span>
                  </div>
                  {atSchool && (
                    <>
                      <div className="flex items-center gap-3 p-4">
                        <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                        <span className="font-semibold capitalize">{selectedDate ? format(selectedDate, "EEEE d. MMMM", { locale: nb }) : "—"}, {SCHOOL_SLOTS[schoolSlot].label.toLowerCase()}</span>
                      </div>
                      <div className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
                        <span className="text-xl" aria-hidden="true">🎒</span>
                        Legg leken i sekken kvelden før, så glemmer du den ikke
                      </div>
                    </>
                  )}
                  {!sendByPost && !atSchool && (
                    <>
                      <div className="flex items-center gap-3 p-4">
                        <MapPin className="h-5 w-5 text-muted-foreground" />
                        <span className="font-semibold">{placeLabel()}</span>
                      </div>
                      <div className="flex items-center gap-3 p-4">
                        <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                        <span className="font-semibold capitalize">{selectedDate ? format(selectedDate, "EEEE d. MMMM", { locale: nb }) : "—"} kl. {selectedTime}</span>
                      </div>
                    </>
                  )}
                  {sendByPost && shippingNote && <p className="p-4 text-sm text-muted-foreground">«{shippingNote}»</p>}
                </div>
                <Button variant="outline" onClick={handleChatClick} disabled={openingChat} className="h-12 w-full rounded-[10px] border-2 font-bold">
                  <MessageCircle className="mr-2 h-5 w-5" /> {openingChat ? "Åpner chatten …" : `Skriv til ${otherFirst} først`}
                </Button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Sticky actions above the tab bar */}
      <div className="app-wizard-actions fixed inset-x-0 z-20 border-t bg-background/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-2">
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep(step - 1)} className="h-14 flex-1 rounded-[10px] border-2 text-base font-bold">
              Tilbake
            </Button>
          )}
          {step < last ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canNext} className="h-14 flex-[1.6] rounded-[10px] text-lg font-extrabold">
              Neste
            </Button>
          ) : (
            <Button onClick={() => createMeetingMutation.mutate()} disabled={createMeetingMutation.isPending} className="h-14 flex-[1.6] rounded-[10px] text-lg font-extrabold">
              {createMeetingMutation.isPending ? "Lagrer …" : "Bekreft byttet"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
