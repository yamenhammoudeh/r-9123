import { LegalLayout } from "@/components/legal/LegalLayout";

const TermsPage = () => (
  <LegalLayout title="Brukervilkår" updated="10. november 2026">
    <p>
      Disse vilkårene gjelder for bruk av Lekebytte (lekebytte.no). Ved å opprette konto eller bruke tjenesten godtar
      du vilkårene. Les også <a href="/personvern">personvernerklæringen</a>.
    </p>

    <h2>1. Hva Lekebytte er</h2>
    <p>
      Lekebytte er en møteplass der privatpersoner kan bytte, gi bort og selge brukte leker til hverandre. Lekebytte
      er ikke part i avtalene mellom brukerne, eier ikke lekene og selger ikke noe selv (med unntak av mynter i appen).
    </p>

    <h2>2. Konto og alder</h2>
    <ul>
      <li>Du må oppgi riktige opplysninger og holde innloggingen hemmelig.</li>
      <li>Barn under 13 år kan bare bruke appen med samtykke og tilsyn fra foresatt. Foresatte er ansvarlige for barnets bruk.</li>
      <li>Vi kan stenge kontoer som bryter vilkårene.</li>
    </ul>

    <h2>3. Annonser og innhold</h2>
    <ul>
      <li>Du er selv ansvarlig for at annonsen er korrekt, at du eier leken, og at du har rett til bildene.</li>
      <li>Forbudt: våpen, farlige eller tilbakekalte produkter, ulovlige varer, forfalskninger, støtende innhold og annet enn leker og barneutstyr.</li>
      <li>Du gir Lekebytte rett til å vise innholdet ditt i tjenesten. Vi kan fjerne innhold uten varsel.</li>
      <li>KI-genererte forslag (tekst, pris, bildeforbedring) er bare forslag. Du må selv kontrollere at de stemmer.</li>
    </ul>

    <h2>4. Bytte, kjøp og møter</h2>
    <ul>
      <li>Avtaler inngås direkte mellom brukerne, og brukerne er selv ansvarlige for å oppfylle dem.</li>
      <li>Sjekk leken før du tar den med hjem. Kontroller at den er trygg og egnet for barnets alder (CE-merking, smådeler).</li>
      <li>Møt på offentlige steder, og barn skal alltid ha med en voksen.</li>
      <li>Mellom privatpersoner gjelder kjøpsloven, ikke forbrukerkjøpsloven. Brukte leker selges som de er.</li>
    </ul>

    <h2>5. Mynter</h2>
    <p>
      Mynter er en virtuell verdi som bare kan brukes i Lekebytte. De kan ikke veksles til penger. Kjøpte mynter
      refunderes ikke, med mindre loven krever det. Angreretten for digitalt innhold faller bort når myntene er levert
      og du har samtykket til det.
    </p>

    <h2>6. Ansvarsbegrensning</h2>
    <p>
      Lekebytte leveres «som den er». Så langt loven tillater er Lekebytte ikke ansvarlig for lekenes kvalitet,
      sikkerhet eller lovlighet, for brukernes oppførsel, for avtaler mellom brukere, for tap ved bytter, kjøp eller
      møter, eller for indirekte tap. Lekebytte er heller ikke ansvarlig for driftsstans eller tap av data. Dette
      begrenser ikke ansvar som ikke kan fraskrives etter norsk lov, for eksempel ved grov uaktsomhet eller forsett.
    </p>

    <h2>7. Melde fra</h2>
    <p>
      Meld fra om annonser, brukere eller farlige produkter med «Rapporter»-knappen eller via
      <a href="/support"> kontaktskjemaet</a>. Ulovlige forhold kan også meldes til politiet.
    </p>

    <h2>8. Endringer og avslutning</h2>
    <p>
      Vi kan endre vilkårene og varsler da om vesentlige endringer i appen. Du kan når som helst slette kontoen din.
    </p>

    <h2>9. Lovvalg</h2>
    <p>Norsk rett gjelder. Tvister søkes løst i minnelighet, ellers ved norske domstoler.</p>
  </LegalLayout>
);

export default TermsPage;
