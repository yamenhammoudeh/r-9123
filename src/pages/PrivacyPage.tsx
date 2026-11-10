import { LegalLayout } from "@/components/legal/LegalLayout";

const PrivacyPage = () => (
  <LegalLayout title="Personvernerklæring" updated="10. november 2026">
    <p>
      Denne erklæringen forklarer hvilke personopplysninger Lekebytte (lekebytte.no) samler inn, hvorfor, og hvilke
      rettigheter du har etter personvernforordningen (GDPR) og personopplysningsloven.
    </p>

    <h2>1. Behandlingsansvarlig</h2>
    <p>
      Lekebytte er behandlingsansvarlig for opplysningene som beskrives her. Spørsmål om personvern sendes via
      <a href="/support"> kontaktskjemaet</a>.
    </p>

    <h2>2. Hvilke opplysninger vi samler inn</h2>
    <ul>
      <li><strong>Konto:</strong> navn, e-post og/eller telefonnummer, adresse/sted, profilbilde og passord (lagret kryptert).</li>
      <li><strong>Annonser:</strong> bilder, beskrivelser, pris, kategori og omtrentlig hentested.</li>
      <li><strong>Meldinger og bytter:</strong> chatmeldinger, tilbud, avtalte møter og vurderinger.</li>
      <li><strong>Posisjon (GPS):</strong> bare hvis du selv tillater det, for å vise leker i nærheten og avstand. Du kan når som helst slå det av i telefonens innstillinger.</li>
      <li><strong>Teknisk informasjon:</strong> enhetstype, nettleser og varslingstoken for push-varsler.</li>
    </ul>

    <h2>3. Hvorfor vi bruker opplysningene (rettslig grunnlag)</h2>
    <ul>
      <li>For å levere tjenesten du har bedt om: konto, annonser, chat og bytter (avtale, GDPR art. 6 nr. 1 b).</li>
      <li>Posisjon, push-varsler og markedsføring: ditt samtykke (art. 6 nr. 1 a), som du kan trekke tilbake.</li>
      <li>Sikkerhet, svindelforebygging og moderering av innhold: berettiget interesse (art. 6 nr. 1 f).</li>
      <li>Regnskap ved kjøp av mynter: rettslig forpliktelse (art. 6 nr. 1 c).</li>
    </ul>

    <h2>4. Barn</h2>
    <p>
      Lekebytte kan brukes av barn sammen med en forelder eller foresatt. Barn under 13 år skal kun bruke appen med
      samtykke og tilsyn fra en foresatt, som kan koble seg til barnets konto. Foresatte kan be om innsyn i eller
      sletting av barnets opplysninger.
    </p>

    <h2>5. Hvem vi deler opplysninger med</h2>
    <p>Vi selger aldri opplysningene dine. Vi bruker disse leverandørene (databehandlere) for å drive tjenesten:</p>
    <ul>
      <li>Lovable Cloud: lagring av konto, annonser og meldinger.</li>
      <li>Twilio: utsending av SMS-koder.</li>
      <li>Google og Apple: innlogging dersom du velger det, og kart/adressesøk (Google Maps).</li>
      <li>OpenStreetMap (Nominatim): omgjøring av posisjon til stedsnavn.</li>
      <li>Firebase (Google): push-varsler.</li>
      <li>Resend: utsending av e-post.</li>
      <li>KI-tjenester (Lovable AI / OpenAI): analyse av lekebilder og forslag til annonsetekst. Bare bildet og teksten du laster opp sendes.</li>
      <li>Vipps: betaling dersom du kjøper mynter.</li>
    </ul>
    <p>
      Noen leverandører kan behandle data utenfor EU/EØS. Overføring skjer da med lovlig grunnlag, for eksempel EUs
      standard personvernbestemmelser.
    </p>
    <p>
      Andre brukere ser navnet ditt, profilbildet, annonsene dine og omtrentlig sted, men aldri din nøyaktige
      GPS-posisjon, e-post eller telefonnummer.
    </p>

    <h2>6. Besøksstatistikk og informasjonskapsler</h2>
    <p>
      Vi bruker Lovables besøksstatistikk for å forstå hvordan nettstedet brukes. Den bruker ingen
      informasjonskapsler (cookies), lagrer ingenting på enheten din, beholder ikke IP-adresser og identifiserer
      ikke besøkende. Den registrerer hvilke sider som besøkes, hvor besøkende kom fra, land, nettleser,
      operativsystem og enhetstype, hvor lenge man blir, hvor raskt sidene laster, feil og hvilke knapper og lenker
      som klikkes. Detaljerte data lagres i 90 dager og daglige sammendrag i ett år. Dette registreres for alle
      besøkende. Lovable samler inn disse dataene for oss. <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovables personvernerklæring</a> forklarer hvordan de håndteres.
    </p>
    <p>
      Appen lagrer innloggingen din og enkelte valg (for eksempel at du har sagt ja til posisjon) i nettleserens
      lokale lagring. Dette er nødvendig for at appen skal fungere. Skrifttyper lastes fra Google Fonts, som da
      mottar IP-adressen din. Innlogging med Google eller Apple sender data til disse selskapene etter deres egne vilkår.
    </p>

    <h2>7. Hvor lenge vi lagrer</h2>
    <p>
      Vi lagrer opplysningene så lenge du har konto. Sletter du kontoen, slettes profil, annonser og meldinger innen
      30 dager, med unntak av det vi må beholde etter bokføringsloven (opptil 5 år).
    </p>

    <h2>8. Dine rettigheter</h2>
    <ul>
      <li>Innsyn i opplysningene vi har om deg.</li>
      <li>Retting av feil og sletting av konto.</li>
      <li>Begrensning av og protest mot behandling.</li>
      <li>Dataportabilitet (få utlevert dine data).</li>
      <li>Trekke tilbake samtykke når som helst.</li>
    </ul>
    <p>
      Kontakt oss via <a href="/support">kontaktskjemaet</a>. Du kan også klage til
      <a href="https://www.datatilsynet.no" target="_blank" rel="noreferrer"> Datatilsynet</a>.
    </p>

    <h2>9. Sikkerhet</h2>
    <p>
      Data overføres kryptert (HTTPS), passord lagres kryptert, og tilgang til data er begrenset med tilgangsregler.
    </p>

    <h2>10. Endringer</h2>
    <p>Vi kan oppdatere erklæringen. Vesentlige endringer varsles i appen.</p>
  </LegalLayout>
);

export default PrivacyPage;
