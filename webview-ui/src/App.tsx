import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrainCircuit, Moon, RotateCcw, Sun } from "lucide-react";

import { Button } from "./components/ui/button";
import { ChatMessage } from "./components/chat/ChatMessage";
import { ThinkingBubble } from "./components/chat/ThinkingBubble";
import { FinalConfigCard } from "./components/chat/FinalConfigCard";
import { ChatInput } from "./components/chat/ChatInput";
import { mockAIResponse } from "./lib/mock-ai";
import { getVsCodeApi } from "./lib/vscode";
import type { ChatMessage as ChatMessageType, ConversationPhase, FinalConfig } from "./types/chat";

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

const GREETING: ChatMessageType = {
  id: "greeting",
  role: "assistant",
  text: "Hey! 👋 I'm your **3hirdGen Architect**.\n\nTell me what you want to build — describe it in your own words, and I'll ask a few follow-up questions to figure out the perfect stack for you.\n\nFor example: *\"I want to build a POS system for a small cafe\"* or *\"I need a SaaS dashboard for managing freelance projects.\"*",
  phase: "greeting",
  timestamp: Date.now(),
};

const SUGGESTION_PROMPTS = [
  "I want to build a POS system for a restaurant",
  "I need a SaaS dashboard for project management",
  "I want to build an e-commerce store",
  "I need a portfolio site with a blog",
];

export default function App() {
  const [messages, setMessages] = useState<ChatMessageType[]>([GREETING]);
  const [isThinking, setIsThinking] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [phase, setPhase] = useState<ConversationPhase>("greeting");
  const [finalConfig, setFinalConfig] = useState<FinalConfig | null>(null);
  const [isGenerated, setIsGenerated] = useState(false);

  const vscode = useMemo(() => getVsCodeApi(), []);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, finalConfig]);

  const toggleTheme = useCallback(() => {
    setIsDark((previous) => {
      const next = !previous;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (isThinking || phase === "done") return;

      const userMessage: ChatMessageType = {
        id: generateId(),
        role: "user",
        text,
        timestamp: Date.now(),
      };

      const updatedHistory = [...messages, userMessage];
      setMessages(updatedHistory);
      setIsThinking(true);

      if (vscode) {
        vscode.postMessage({
          command: "chat:user_message",
          text,
          history: updatedHistory,
        });
      }

      try {
        // In browser mode: use mock AI. In VS Code: the extension sends back a message.
        if (!vscode) {
          const response = await mockAIResponse(updatedHistory);

          const assistantMessage: ChatMessageType = {
            id: generateId(),
            role: "assistant",
            text: response.text,
            phase: response.phase,
            timestamp: Date.now(),
          };

          setMessages((prev) => [...prev, assistantMessage]);
          setPhase(response.phase);

          if (response.finalConfig) {
            setFinalConfig(response.finalConfig);
          }
        }
      } finally {
        setIsThinking(false);
      }
    },
    [isThinking, messages, phase, vscode]
  );

  // Listen for messages coming from the VS Code extension
  useEffect(() => {
    if (!vscode) return;

    const handler = (event: MessageEvent) => {
      const msg = event.data;

      if (msg.command === "chat:thinking") {
        setIsThinking(true);
        return;
      }

      if (msg.command === "chat:assistant_message") {
        setIsThinking(false);
        setPhase(msg.phase);
        setMessages((prev) => [
          ...prev,
          {
            id: generateId(),
            role: "assistant",
            text: msg.text,
            phase: msg.phase,
            timestamp: Date.now(),
          },
        ]);
        return;
      }

      if (msg.command === "chat:final_config") {
        setIsThinking(false);
        setFinalConfig(msg.config);
        setPhase("recommendation");
        return;
      }

      if (msg.command === "chat:error") {
        setIsThinking(false);
        setMessages((prev) => [
          ...prev,
          {
            id: generateId(),
            role: "assistant",
            text: `⚠️ Something went wrong: ${msg.message}`,
            phase: "clarifying",
            timestamp: Date.now(),
          },
        ]);
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [vscode]);

  const handleConfirm = useCallback(() => {
    if (!finalConfig) return;

    const payload = {
      command: "chat:final_config",
      config: finalConfig,
    };

    if (vscode) {
      vscode.postMessage(payload);
    } else {
      console.log("[Browser Test] Final config:", payload);
    }

    setPhase("done");
    setIsGenerated(true);

    setMessages((prev) => [
      ...prev,
      {
        id: generateId(),
        role: "assistant",
        text: "✅ Architecture generated! Your project scaffold is being created. Check your workspace for the generated files.",
        phase: "done",
        timestamp: Date.now(),
      },
    ]);
  }, [finalConfig, vscode]);

  const handleRestart = useCallback(() => {
    setMessages([GREETING]);
    setPhase("greeting");
    setFinalConfig(null);
    setIsThinking(false);
    setIsGenerated(false);

    if (vscode) {
      vscode.postMessage({ command: "chat:reset" });
    }
  }, [vscode]);

  const showSuggestions = messages.length === 1 && phase === "greeting";
  const showFinalConfig = finalConfig !== null && !isGenerated;

  return (
    <main className="flex h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <BrainCircuit className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">3hirdGen Architect</p>
            <p className="text-xs text-muted-foreground leading-tight">AI-powered stack wizard</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleRestart} className="text-muted-foreground hover:text-foreground">
            <RotateCcw className="size-4" />
            Reset
          </Button>
          <Button variant="ghost" size="sm" onClick={toggleTheme}>
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>
      </motion.header>

      {/* Phase indicator */}
      {phase !== "greeting" && (
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-5 py-2">
          {(["discovery", "clarifying", "recommendation", "done"] as ConversationPhase[]).map(
            (p, i) => {
              const phases: ConversationPhase[] = ["discovery", "clarifying", "recommendation", "done"];
              const currentIndex = phases.indexOf(phase === "confirmation" ? "recommendation" : phase);
              const isActive = p === phase || (p === "recommendation" && phase === "confirmation");
              const isComplete = i < currentIndex;

              return (
                <div key={p} className="flex items-center gap-2">
                  <div
                    className={`h-1.5 w-8 rounded-full transition-colors ${
                      isComplete ? "bg-primary" : isActive ? "bg-primary/60" : "bg-border"
                    }`}
                  />
                  {i === 0 && (
                    <span className="text-xs text-muted-foreground capitalize">{p}</span>
                  )}
                </div>
              );
            }
          )}
          <span className="ml-auto text-xs font-medium capitalize text-muted-foreground">{phase}</span>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          {/* Suggestion chips */}
          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex flex-wrap gap-2 pb-2"
              >
                {SUGGESTION_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
                  >
                    {prompt}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat messages */}
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

          {/* Thinking bubble */}
          <AnimatePresence>
            {isThinking && <ThinkingBubble />}
          </AnimatePresence>

          {/* Final config card */}
          <AnimatePresence>
            {showFinalConfig && (
              <FinalConfigCard
                config={finalConfig!}
                onConfirm={handleConfirm}
                onRestart={handleRestart}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Input */}
      {phase !== "done" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="shrink-0 border-t border-border px-5 py-4"
        >
          <div className="mx-auto w-full max-w-3xl">
            <ChatInput
              onSend={sendMessage}
              disabled={isThinking}
              placeholder={
                phase === "greeting"
                  ? "Describe what you want to build..."
                  : phase === "recommendation"
                  ? "Confirm or ask to change something..."
                  : "Answer the question above..."
              }
            />
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Press <kbd className="rounded border border-border px-1 py-0.5 font-mono">Enter</kbd> to send ·{" "}
              <kbd className="rounded border border-border px-1 py-0.5 font-mono">Shift+Enter</kbd> for new line
              {!vscode && " · Running in browser mode"}
            </p>
          </div>
        </motion.div>
      )}

      {/* Done state CTA */}
      {phase === "done" && (
        <div className="shrink-0 border-t border-border px-5 py-4 text-center">
          <Button variant="outline" onClick={handleRestart}>
            <RotateCcw className="size-4" />
            Start a new project
          </Button>
        </div>
      )}
    </main>
  );
}
