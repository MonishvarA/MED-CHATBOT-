import { SendHorizonal } from "lucide-react";
import { useState } from "react";
import VoiceInputButton from "./VoiceInputButton";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

const ChatInput = ({ onSend, disabled }: ChatInputProps) => {
  const [value, setValue] = useState("");

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
  };

  return (
    <div className="glass-panel p-2 flex items-center gap-2" style={{ boxShadow: '0 0 25px -8px hsl(var(--primary) / 0.25), inset 0 1px 0 0 hsla(210 40% 95% / 0.08)' }}>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
        placeholder="Ask a medical question..."
        disabled={disabled}
        className="glass-input flex-1 text-sm"
      />
      <VoiceInputButton onResult={(text) => { setValue(text); }} />
      <button
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        className="flex items-center justify-center w-10 h-10 rounded-xl glass-btn disabled:opacity-40 disabled:cursor-not-allowed p-0"
        title="Send"
      >
        <SendHorizonal size={18} className="text-foreground" />
      </button>
    </div>
  );
};

export default ChatInput;
