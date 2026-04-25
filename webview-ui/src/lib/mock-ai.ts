import type { ChatMessage, ConversationPhase, FinalConfig } from "../types/chat";

interface AIResponse {
  text: string;
  phase: ConversationPhase;
  finalConfig?: FinalConfig;
}

function extractIntent(history: ChatMessage[]) {
  const userMessages = history.filter((m) => m.role === "user");
  const firstMessage = userMessages[0]?.text?.toLowerCase() ?? "";

  const hasUsers =
    history.some((m) => m.role === "user" && /yes|login|account|auth|user/i.test(m.text)) ||
    /login|account|auth|user/i.test(firstMessage);

  const needsDB =
    history.some((m) => m.role === "user" && /yes|data|store|record|database|db/i.test(m.text)) ||
    /data|store|record|database|inventory|order/i.test(firstMessage);

  const needsRealtime = history.some(
    (m) => m.role === "user" && /yes|real|live|realtime|notification/i.test(m.text)
  );

  const needsPayments = history.some(
    (m) => m.role === "user" && /yes|payment|billing|stripe|subscription/i.test(m.text)
  );

  const projectType = (() => {
    if (/pos|cashier|point.of.sale/i.test(firstMessage)) return "pos";
    if (/dashboard|admin|management/i.test(firstMessage)) return "dashboard";
    if (/shop|store|ecommerce|e-commerce/i.test(firstMessage)) return "ecommerce";
    if (/lms|learning|course|education/i.test(firstMessage)) return "lms";
    if (/saas|subscription|platform/i.test(firstMessage)) return "saas";
    if (/blog|cms|content/i.test(firstMessage)) return "blog";
    if (/portfolio|personal/i.test(firstMessage)) return "portfolio";
    if (/api|backend/i.test(firstMessage)) return "api";
    return "saas";
  })();

  return { hasUsers, needsDB, needsRealtime, needsPayments, projectType };
}

function buildFinalConfig(history: ChatMessage[], intent: ReturnType<typeof extractIntent>): FinalConfig {
  const { hasUsers, needsDB, needsRealtime, needsPayments, projectType } = intent;
  const firstMessage = history.filter((m) => m.role === "user")[0]?.text ?? "";

  return {
    projectType,
    projectDescription: firstMessage,
    databaseRequired: needsDB || hasUsers,
    databaseReason:
      needsDB || hasUsers
        ? "Persistent records or user accounts require a database."
        : "This project can remain static — no database needed yet.",
    authRequired: hasUsers,
    stack: {
      frontend: projectType === "portfolio" || projectType === "api" ? "react-vite" : "nextjs",
      backend: needsRealtime || needsPayments ? "fastapi" : "next-api",
      database: needsDB || hasUsers ? (projectType === "blog" ? "mongodb" : "neondb") : "none",
      auth: hasUsers ? "clerk" : "none",
    },
    features: [
      hasUsers && "Authentication",
      needsDB && "Database & ORM",
      needsRealtime && "Real-time subscriptions",
      needsPayments && "Payment integration (Stripe)",
    ].filter(Boolean) as string[],
  };
}

export async function mockAIResponse(history: ChatMessage[]): Promise<AIResponse> {
  await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 600));

  const userMessages = history.filter((m) => m.role === "user");
  const count = userMessages.length;
  const lastUserText = userMessages[userMessages.length - 1]?.text ?? "";

  // First message — initial prompt
  if (count === 1) {
    return {
      text: `Got it! You want to build **"${lastUserText}"**.\n\nLet me ask a few quick questions so I can recommend the right stack.\n\n**Will users need to create accounts or log in?**`,
      phase: "discovery",
    };
  }

  if (count === 2) {
    return {
      text: `Got it. **Will this app need to store and query data long-term?**\n\nFor example: orders, records, inventory, posts, or user profiles.`,
      phase: "clarifying",
    };
  }

  if (count === 3) {
    return {
      text: `Understood. **Do you need real-time updates?**\n\nLike a live dashboard, chat, stock ticker, or push notifications.`,
      phase: "clarifying",
    };
  }

  if (count === 4) {
    return {
      text: `Almost done. **Do you need payments or billing?**\n\nLike Stripe checkout, subscriptions, or invoicing.`,
      phase: "clarifying",
    };
  }

  // Final — build recommendation
  const intent = extractIntent(history);
  const config = buildFinalConfig(history, intent);

  const stackSummary = [
    `**Frontend:** ${config.stack.frontend === "nextjs" ? "Next.js 14" : "React + Vite"}`,
    `**Backend:** ${config.stack.backend === "fastapi" ? "FastAPI (Python)" : "Next.js API / Server Actions"}`,
    `**Database:** ${config.stack.database === "none" ? "None (static)" : config.stack.database === "neondb" ? "Neon DB (Serverless Postgres)" : config.stack.database === "supabase" ? "Supabase" : "MongoDB"}`,
    `**Auth:** ${config.stack.auth === "none" ? "None" : config.stack.auth === "clerk" ? "Clerk" : "Supabase Auth"}`,
  ].join("\n");

  const featureList =
    config.features.length > 0
      ? `\n\n**Features included:**\n${config.features.map((f) => `- ${f}`).join("\n")}`
      : "";

  return {
    text: `Here is my recommendation for your **${config.projectType}** project:\n\n${stackSummary}${featureList}\n\n**Database required:** ${config.databaseRequired ? "Yes" : "No"} — ${config.databaseReason}\n\nDoes this look right to you? You can **confirm** to generate the architecture, or let me know what to change.`,
    phase: "recommendation",
    finalConfig: config,
  };
}
