import { useState, useRef, useEffect } from "react";
import { Bot, Loader2 } from "lucide-react";
import ChatMessage, { Message } from "./ChatMessage";
import ChatInput from "./ChatInput";
import { API_BASE } from "@/lib/api";

const ChatbotPanel = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (text: string) => {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text,
    };

    setMessages((prev) => [...prev, userMsg]);

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: text,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to get response");
      }

      const data = await res.json();

      console.log("Chatbot API Response:", data);

      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: "ai",
        text: String(data.answer || "No response received.").slice(0, 3000),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      console.error("Chatbot Error:", error);

      const errMsg: Message = {
        id: crypto.randomUUID(),
        role: "ai",
        text: "Sorry, I couldn't reach the medical AI service. Please try again later.",
      };

      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto animate-slide-up">
      <div
        className="glass-panel-glow animate-float p-6 flex flex-col"
        style={{ height: "calc(100vh - 140px)" }}
      >
        {/* Header */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 mb-2">
            <Bot className="text-primary" size={28} />

            <h1 className="text-2xl font-bold text-foreground">
              Medical AI Assistant
            </h1>
          </div>

          <p className="text-sm text-muted-foreground">
            Ask medical questions or use voice input.
          </p>
        </div>

        {/* Chat Area */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 scrollbar-thin"
        >
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground text-sm opacity-60">
                Start a conversation…
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <ChatMessage key={msg.id} {...msg} />
          ))}

          {loading && (
            <div className="flex justify-start animate-slide-left">
              <div className="bubble-ai flex items-center gap-2">
                <Loader2
                  size={16}
                  className="animate-spin text-primary"
                />

                <span className="text-sm text-muted-foreground">
                  Thinking…
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <ChatInput onSend={handleSend} disabled={loading} />
      </div>
    </div>
  );
};

export default ChatbotPanel;