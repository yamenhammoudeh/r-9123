import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, PlayCircle, MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Mascot } from "@/components/fun/Mascot";
import { showIntroAgain } from "@/components/fun/FirstRunIntro";
import { Icon3D, type Icon3DName } from "@/components/fun/Icon3D";

const STEPS: { icon: Icon3DName; tint: string; title: string; text: string }[] = [
  { icon: "camera", tint: "bg-[hsl(var(--sky-soft))]", title: "Ta bilde av en leke", text: "Trykk på den store + knappen nederst. Ta et bilde, så skriver AI navnet og teksten for deg. Du kan også fjerne bakgrunnen med ett trykk." },
  { icon: "search", tint: "bg-[hsl(var(--sun-soft))]", title: "Finn noe du liker", text: "På Utforsk ser du leker i nærheten. Trykk på en leke for å se mer, og på hjertet for å lagre den." },
  { icon: "swap", tint: "bg-[hsl(var(--peach-soft))]", title: "Trykk «Bytt»", text: "Velg hvilken av dine leker du vil gi, og trykk «Send bytte!». Den andre familien får beskjed med en gang." },
  { icon: "handshake", tint: "bg-[hsl(var(--sky-soft))]", title: "Møtes og bytt", text: "Når de sier ja, avtaler dere tid og sted i chatten. Møtes på et trygt, offentlig sted – gjerne med en voksen." },
  { icon: "star", tint: "bg-[hsl(var(--sun-soft))]", title: "Gi en stjerne", text: "Etter byttet gir dere hverandre en vurdering. Da blir det tryggere for alle." },
];

const FAQ = [
  { q: "Koster det noe?", a: "Nei. Å legge ut leker og bytte er gratis. Mynter er valgfritt, hvis du vil gi litt ekstra i et bytte." },
  { q: "Hva er mynter?", a: "Mynter er appens egne poeng. Du kan legge til mynter når lekene ikke er like mye verdt, så byttet blir rettferdig." },
  { q: "Hva om de sier nei?", a: "Ingen fare! Du får beskjed, og kan prøve en annen leke eller sende et nytt forslag." },
  { q: "Er det trygt for barn?", a: "Barn kan ha egen konto koblet til en forelder. Forelderen godkjenner byttene. Møt alltid på et offentlig sted, og ta med en voksen." },
  { q: "Hvordan tar jeg et godt bilde?", a: "Legg leken på gulvet eller et bord, i godt lys nær et vindu. Hold telefonen stille. Trykk «Fjern bakgrunn» for et ekstra fint bilde." },
  { q: "Hvordan sletter jeg en leke?", a: "Gå til Meg, trykk på leken og velg «Slett» eller «Marker som byttet»." },
];

/** "Slik bytter du" – plain-language guide for kids and grown-ups. */
const HowItWorksPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="app-header sticky top-0 z-10 px-3 pt-2 pb-3">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" aria-label="Tilbake" onClick={() => navigate(-1)} className="app-header-btn h-11 w-11 rounded-full bg-transparent">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-extrabold">Slik bytter du</h1>
        </div>
      </header>

      <div className="mx-auto max-w-xl px-4">
        <section className="relative mt-3 overflow-hidden rounded-[32px] bg-[hsl(var(--sun-soft))] p-5">
          <span aria-hidden="true" className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-secondary/70" />
          <div className="relative flex items-center gap-3">
            <Mascot size={96} mood="wave" />
            <div>
              <p className="text-xl font-extrabold leading-tight">Det er superenkelt!</p>
              <p className="text-sm text-muted-foreground">Fem små steg. Bamse viser deg.</p>
            </div>
          </div>
          <Button onClick={showIntroAgain} className="relative mt-4 h-12 w-full rounded-full font-bold">
            <PlayCircle className="mr-2 h-5 w-5" /> Se introen igjen
          </Button>
        </section>

        <ol className="mt-6 space-y-4">
          {STEPS.map((s, i) => (
            <motion.li
              key={s.title}
              className="flex gap-4 rounded-[26px] bg-card p-4 ring-1 ring-border/70"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.05 }}
            >
              <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ${s.tint}`}>
                <Icon3D name={s.icon} size={44} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-primary">Steg {i + 1}</p>
                <h2 className="text-lg font-extrabold leading-snug">{s.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </div>
            </motion.li>
          ))}
        </ol>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button onClick={() => navigate("/add")} className="h-14 rounded-full text-base font-extrabold"><Icon3D name="camera" size={26} className="mr-1.5" /> Legg ut leke</Button>
          <Button variant="outline" onClick={() => { localStorage.setItem("forceProductTour", "1"); navigate("/"); }} className="h-14 rounded-full border-2 text-base font-bold">
            <MapPinned className="mr-1.5 h-5 w-5" /> Vis rundt
          </Button>
        </div>

        <h2 className="mt-8 mb-2 text-xl font-extrabold">Spørsmål og svar</h2>
        <Accordion type="single" collapsible className="rounded-[26px] bg-card px-4 ring-1 ring-border/70">
          {FAQ.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="min-h-12 text-left text-base font-bold">{f.q}</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
};

export default HowItWorksPage;
