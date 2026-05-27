import { LegalShell } from "@/components/legal/LegalShell";

export default function PrivacyPolicyPage() {
  return (
    <LegalShell title="Privacy Policy" eyebrow="Privacy">
      <p>
        Lumora Convert is designed as a local browser tool. Files are converted in the browser and
        are not uploaded by this V1 application.
      </p>
      <h2>File Data</h2>
      <p>
        The app uses local object URLs and browser rendering APIs to preview and convert files.
        Object URLs are revoked when files are removed or replaced.
      </p>
      <h2>Cookies and Analytics</h2>
      <p>
        This app does not use analytics, advertising pixels, tracking cookies, or a cookie consent
        banner.
      </p>
      <h2>Contact</h2>
      <p>Privacy questions can be sent to privacy@example.com.</p>
    </LegalShell>
  );
}
