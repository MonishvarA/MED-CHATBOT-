import SpeakerButton from "./SpeakerButton";

export interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
}

const ChatMessage = ({ role, text }: Message) => {
  return (
    <div
      className={`flex ${
        role === "user" ? "justify-end" : "justify-start"
      } ${
        role === "user"
          ? "animate-slide-right"
          : "animate-slide-left"
      }`}
    >
      <div
        className={`max-w-[75%] flex items-end gap-2 ${
          role === "user"
            ? "flex-row-reverse"
            : ""
        }`}
      >
        <div
          className={
            role === "user"
              ? "bubble-user"
              : "bubble-ai"
          }
        >
          <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words overflow-hidden">
            {text}
          </div>
        </div>

        {role === "ai" && (
          <SpeakerButton text={text} />
        )}
      </div>
    </div>
  );
};

export default ChatMessage;