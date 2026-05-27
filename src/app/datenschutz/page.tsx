import { LegalShell } from "@/components/legal/LegalShell";

export default function DatenschutzPage() {
  return (
    <LegalShell title="Datenschutzerklaerung" eyebrow="Privacy">
      <p>
        Diese V1 verarbeitet Dateien lokal im Browser. Es werden keine Dateien auf einen Server
        hochgeladen, keine Analytics eingesetzt und keine Tracking-Cookies gesetzt.
      </p>
      <h2>Local File Processing</h2>
      <p>
        Ausgewaehlte Dateien werden ausschliesslich mit Browser APIs wie Canvas, Blob URLs und PDF
        Generation verarbeitet. Blob URLs existieren nur lokal im aktuellen Browser-Kontext.
      </p>
      <h2>No Tracking</h2>
      <p>
        Die Anwendung nutzt keine Analyse-Dienste, keine Werbenetzwerke, keine Social Plugins und
        kein Consent Management Platform System.
      </p>
      <h2>Server Logs</h2>
      <p>
        Beim Abruf der Website koennen technisch notwendige Server-Logs durch den Hosting-Anbieter
        entstehen. Diese dienen dem sicheren Betrieb der Website.
      </p>
      <h2>Contact</h2>
      <p>Fuer Datenschutzanfragen kontaktieren Sie bitte privacy@example.com.</p>
    </LegalShell>
  );
}
