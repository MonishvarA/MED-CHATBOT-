import { useState } from "react";
import Navbar from "@/components/Navbar";
import ChatbotPanel from "@/components/ChatbotPanel";
import DDICheckerPanel from "@/components/DDICheckerPanel";
import XrayDiagnosisPanel from "@/components/XrayDiagnosisPanel";
import ParticlesBackground from "@/components/ParticlesBackground";

const Index = () => {
  const [activeSection, setActiveSection] = useState<"xray" | "chatbot" | "ddi">("xray");

  return (
    <div className="app-bg min-h-screen relative">
      <ParticlesBackground />
      <Navbar activeSection={activeSection} onNavigate={setActiveSection} />
      <main className="relative z-10 pt-24 px-4 pb-8">
        {activeSection === "xray" && <XrayDiagnosisPanel />}
        {activeSection === "chatbot" && <ChatbotPanel />}
        {activeSection === "ddi" && <DDICheckerPanel />}
      </main>
    </div>
  );
};

export default Index;
