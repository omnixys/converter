import Link from "next/link";

const footerLinks = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy-policy", label: "Privacy Policy" },
];

export function Footer() {
  return (
    <footer className="footer-shell">
      <div className="footer-inner">
        <p>Lumora Convert runs locally in the browser. No analytics, no tracking, no cookie banner.</p>
        <nav aria-label="Footer navigation">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href} className="focus-ring">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
