import { motion } from "framer-motion";
import { CheckCircle2, Database, Key, Layers, Server, Sparkles, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import type { FinalConfig } from "../../types/chat";

const STACK_LABELS: Record<string, string> = {
  nextjs: "Next.js 14",
  "react-vite": "React + Vite",
  fastapi: "FastAPI (Python)",
  "next-api": "Next.js API / Actions",
  none: "None",
  supabase: "Supabase",
  neondb: "Neon DB (Serverless Postgres)",
  mongodb: "MongoDB",
  clerk: "Clerk",
  "supabase-auth": "Supabase Auth",
};

interface Props {
  config: FinalConfig;
  onConfirm: () => void;
  onRestart: () => void;
}

export function FinalConfigCard({ config, onConfirm, onRestart }: Props) {
  const rows = [
    { icon: <Layers className="size-4" />, label: "Frontend", value: STACK_LABELS[config.stack.frontend] },
    { icon: <Server className="size-4" />, label: "Backend", value: STACK_LABELS[config.stack.backend] },
    { icon: <Database className="size-4" />, label: "Database", value: STACK_LABELS[config.stack.database] },
    { icon: <Key className="size-4" />, label: "Auth", value: STACK_LABELS[config.stack.auth] },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-primary" />
            Architecture Recommendation
          </CardTitle>
          <p className="text-xs text-muted-foreground capitalize">{config.projectType} · {config.projectDescription}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs"
              >
                <span className="text-primary">{row.icon}</span>
                <span className="text-muted-foreground">{row.label}</span>
                <span className="ml-auto font-medium">{row.value}</span>
              </div>
            ))}
          </div>

          {config.features.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Included Features</p>
              <div className="flex flex-wrap gap-1.5">
                {config.features.map((feature) => (
                  <span
                    key={feature}
                    className="flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                  >
                    <CheckCircle2 className="size-3" />
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button onClick={onConfirm} className="flex items-center gap-2">
              <Zap className="size-4" />
              Generate Architecture
            </Button>
            <Button variant="ghost" onClick={onRestart} className="text-muted-foreground">
              Start Over
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
