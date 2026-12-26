import { Volume2 } from "lucide-react";
import { useState } from "react";

interface SpeakerButtonProps {
  text: string;
}

const SpeakerButton = ({ text }: SpeakerButtonProps) => {
  const [speaking, setSpeaking] = useState(false);

  const handleSpeak = () => {
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(utterance);
  };

  return (
    <button
      onClick={handleSpeak}
      className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition-all duration-300 cursor-pointer
        ${speaking
          ? "bg-primary/30 text-primary animate-listening shadow-[0_0_15px_-2px_hsl(var(--primary)/0.6)]"
          : "bg-muted/20 text-foreground/70 hover:bg-primary/20 hover:text-primary hover:shadow-[0_0_12px_-2px_hsl(var(--primary)/0.4)]"
        }`}
      title={speaking ? "Stop speaking" : "Read aloud"}
    >
      <Volume2 size={14} />
    </button>
  );
};

export default SpeakerButton;
