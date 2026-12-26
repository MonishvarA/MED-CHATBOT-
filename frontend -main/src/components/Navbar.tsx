import { Bot, Pill, Bone } from "lucide-react";

interface NavbarProps {
  activeSection: "xray" | "chatbot" | "ddi";
  onNavigate: (section: "xray" | "chatbot" | "ddi") => void;
}

const navItems: { key: "xray" | "chatbot" | "ddi"; label: string; icon: typeof Bot }[] = [
  { key: "xray", label: "Wrist X-ray Diagnosis", icon: Bone },
  { key: "chatbot", label: "Chatbot", icon: Bot },
  { key: "ddi", label: "Drug Interaction Checker", icon: Pill },
];

const Navbar = ({ activeSection, onNavigate }: NavbarProps) => {
  return (
    <nav className="fixed top-4 left-1/2 -translate-x-1/2 z-50 glass-panel-glow px-2 py-2 flex gap-2">
      {navItems.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => onNavigate(key)}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 cursor-pointer ${
            activeSection === key
              ? "bg-primary/20 text-primary shadow-[0_0_15px_-3px_hsl(var(--primary)/0.4)]"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
          }`}
        >
          <Icon size={18} />
          {label}
        </button>
      ))}
    </nav>
  );
};

export default Navbar;
