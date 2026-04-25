export type MessageRole = "user" | "assistant" | "system";

export type ConversationPhase =
  | "greeting"
  | "discovery"
  | "clarifying"
  | "recommendation"
  | "confirmation"
  | "done";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  phase?: ConversationPhase;
  timestamp: number;
}

export interface StackConfig {
  frontend: "nextjs" | "react-vite";
  backend: "fastapi" | "next-api";
  database: "none" | "supabase" | "neondb" | "mongodb";
  auth: "none" | "clerk" | "supabase-auth";
}

export interface FinalConfig {
  projectType: string;
  projectDescription: string;
  databaseRequired: boolean;
  databaseReason: string;
  authRequired: boolean;
  stack: StackConfig;
  features: string[];
}

export type VsCodeMessage =
  | { command: "chat:user_message"; text: string; history: ChatMessage[] }
  | { command: "chat:final_config"; config: FinalConfig }
  | { command: "chat:reset" };

export type ExtensionMessage =
  | { command: "chat:assistant_message"; text: string; phase: ConversationPhase }
  | { command: "chat:final_config"; config: FinalConfig }
  | { command: "chat:error"; message: string }
  | { command: "chat:thinking" };
