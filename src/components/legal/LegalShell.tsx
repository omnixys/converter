import Link from "next/link";
import type { ReactNode } from "react";

type LegalShellProps = {
  title: string;
  eyebrow: string;
  children: ReactNode;
};

export function LegalShell({ title, eyebrow, children }: LegalShellProps) {
  return (
    <main className="legal-page">
      <section className="legal-shell glass-panel">
        <Link href="/" className="legal-back focus-ring">
          Back to converter
        </Link>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <div className="legal-content">{children}</div>
      </section>
    </main>
  );
}
