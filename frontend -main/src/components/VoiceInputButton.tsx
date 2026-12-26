import { Mic } from "lucide-react";
import { useState, useCallback } from "react";

interface VoiceInputButtonProps {
  onResult: (text: string) => void;
}

const VoiceInputButton = ({ onResult }: VoiceInputButtonProps) => {
  const [listening, setListening] = useState(false);

  const handleVoice = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      onResult(transcript);
    };
    recognition.start();
  }, [onResult]);

  return (
    <button
      onClick={handleVoice}
      className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-300 cursor-pointer
        ${listening
          ? "bg-primary/30 text-primary animate-listening shadow-[0_0_20px_-3px_hsl(var(--primary)/0.6)]"
          : "bg-muted/20 text-foreground/70 hover:bg-primary/20 hover:text-primary hover:shadow-[0_0_12px_-3px_hsl(var(--primary)/0.3)]"
        }`}
      title="Voice input"
    >
      <Mic size={18} />
    </button>
  );
};

export default VoiceInputButton;
