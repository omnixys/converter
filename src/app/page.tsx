import { ConverterExperience } from "@/components/converter/ConverterExperience";
import { Footer } from "@/components/layout/Footer";
import { FloatingNav } from "@/components/layout/FloatingNav";
import { LiquidExperience } from "@/components/three/LiquidExperience";

export default function Home() {
  return (
    <div className="app-shell">
      <LiquidExperience />
      <div className="atmosphere" />
      <div className="grain" />
      <FloatingNav />
      <main className="main-content">
        <ConverterExperience />
      </main>
      <Footer />
    </div>
  );
}
