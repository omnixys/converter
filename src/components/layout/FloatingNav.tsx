"use client";

import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import WavesOutlinedIcon from "@mui/icons-material/WavesOutlined";
import Link from "next/link";
import { motion } from "framer-motion";

const legalLinks = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy-policy", label: "Privacy" },
];

export function FloatingNav() {
  return (
    <motion.header
      className="floating-nav glass-panel"
      initial={{ y: -28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link href="/" className="nav-brand focus-ring" aria-label="Lumora Convert home">
        <span className="nav-brand__mark">
          <WavesOutlinedIcon fontSize="small" />
        </span>
        <span className="nav-brand__text">Lumora Convert</span>
      </Link>
      <nav className="nav-links" aria-label="Legal navigation">
        {legalLinks.map((link) => (
          <Link key={link.href} href={link.href} className="nav-link focus-ring">
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="nav-signal" aria-label="Local private conversion">
        <AutoAwesomeIcon fontSize="small" />
        <span>Browser-only</span>
        <ShieldOutlinedIcon fontSize="small" />
      </div>
    </motion.header>
  );
}
