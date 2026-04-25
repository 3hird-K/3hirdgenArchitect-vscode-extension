import { motion } from "framer-motion";
import { BrainCircuit, User } from "lucide-react";
import { cn } from "../../utils/cn";
import type { ChatMessage as ChatMessageType } from "../../types/chat";

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br />");
}

interface Props {
  message: ChatMessageType;
}

export function ChatMessage({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn("flex gap-3 w-full", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
          isUser
            ? "border-primary/40 bg-primary/20 text-primary"
            : "border-border bg-card text-muted-foreground"
        )}
      >
        {isUser ? <User className="size-4" /> : <BrainCircuit className="size-4" />}
      </div>

      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "rounded-tr-sm bg-primary text-primary-foreground"
            : "rounded-tl-sm bg-card border border-border text-card-foreground"
        )}
        dangerouslySetInnerHTML={{ __html: renderMarkdown(message.text) }}
      />
    </motion.div>
  );
}
