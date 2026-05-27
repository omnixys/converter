import { LegalShell } from "@/components/legal/LegalShell";

export default function TermsPage() {
  return (
    <LegalShell title="Terms / AGB" eyebrow="Terms">
      <p>
        Lumora Convert wird als browserbasiertes Werkzeug bereitgestellt. Die Nutzung erfolgt im
        Rahmen der technischen Moeglichkeiten des jeweiligen Browsers.
      </p>
      <h2>Use</h2>
      <p>
        Nutzer sind verantwortlich fuer die Rechte an den Dateien, die sie lokal in der Anwendung
        verarbeiten.
      </p>
      <h2>Availability</h2>
      <p>
        Es besteht kein Anspruch auf ununterbrochene Verfuegbarkeit. Die Anwendung kann verbessert,
        geaendert oder eingestellt werden.
      </p>
      <h2>Liability</h2>
      <p>
        Die Konvertierung wird ohne Gewaehr fuer ein bestimmtes Ergebnis bereitgestellt. Pruefen Sie
        exportierte Dateien vor der Weiterverwendung.
      </p>
    </LegalShell>
  );
}
