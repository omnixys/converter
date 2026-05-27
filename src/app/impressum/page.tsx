import { LegalShell } from "@/components/legal/LegalShell";

export default function ImpressumPage() {
  return (
    <LegalShell title="Impressum" eyebrow="Legal notice">
      <p>
        Angaben gemaess § 5 TMG. Bitte ersetzen Sie die Platzhalter vor einer produktiven
        Veroeffentlichung durch die tatsaechlichen Betreiberangaben.
      </p>
      <h2>Provider</h2>
      <p>
        Lumora Convert
        <br />
        Musterstrasse 1
        <br />
        10115 Berlin
        <br />
        Germany
      </p>
      <h2>Contact</h2>
      <p>
        Email: legal@example.com
        <br />
        Phone: +49 30 000000
      </p>
      <h2>Responsible for Content</h2>
      <p>Max Mustermann, Musterstrasse 1, 10115 Berlin, Germany.</p>
    </LegalShell>
  );
}
