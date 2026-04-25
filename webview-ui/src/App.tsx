import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrainCircuit, Layers3, Moon, Sparkles, Sun } from "lucide-react";

import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Checkbox } from "./components/ui/checkbox";
import { Label } from "./components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Separator } from "./components/ui/separator";

interface VsCodeAPI {
  postMessage: (message: unknown) => void;
}

type ProjectType = "portfolio" | "dashboard" | "pos" | "ecommerce" | "lms" | "saas" | "blog" | "api";
type Frontend = "nextjs" | "react-vite";
type Backend = "fastapi" | "next-api";
type Database = "none" | "supabase" | "neondb" | "mongodb";
type Auth = "none" | "clerk" | "supabase-auth";

interface DiscoveryAnswers {
  projectType: ProjectType;
  hasUsers: boolean;
  needsPersistence: boolean;
  needsRealtime: boolean;
  needsPayments: boolean;
  wantsAIAssistant: boolean;
}

interface StackConfig {
  frontend: Frontend;
  backend: Backend;
  database: Database;
  auth: Auth;
}

interface Recommendation {
  databaseRequired: boolean;
  databaseReason: string;
  suggested: StackConfig;
}

interface GenerateMessage {
  command: "generate";
  answers: DiscoveryAnswers;
  config: StackConfig;
  recommendation: Recommendation;
}

const PROJECT_OPTIONS: Array<{ value: ProjectType; label: string }> = [
  { value: "portfolio", label: "Portfolio" },
  { value: "dashboard", label: "Management Dashboard" },
  { value: "pos", label: "POS System" },
  { value: "ecommerce", label: "E-commerce" },
  { value: "lms", label: "LMS" },
  { value: "saas", label: "SaaS Product" },
  { value: "blog", label: "Blog / CMS" },
  { value: "api", label: "API Only" },
];

const FRONTEND_OPTIONS: Array<{ value: Frontend; label: string }> = [
  { value: "nextjs", label: "Next.js 14" },
  { value: "react-vite", label: "React + Vite" },
];

const BACKEND_OPTIONS: Array<{ value: Backend; label: string }> = [
  { value: "fastapi", label: "FastAPI (Python)" },
  { value: "next-api", label: "Next.js API / Actions" },
];

const DATABASE_OPTIONS: Array<{ value: Database; label: string }> = [
  { value: "none", label: "No Database" },
  { value: "supabase", label: "Supabase" },
  { value: "neondb", label: "Neon DB" },
  { value: "mongodb", label: "MongoDB" },
];

const AUTH_OPTIONS: Array<{ value: Auth; label: string }> = [
  { value: "none", label: "No Auth" },
  { value: "clerk", label: "Clerk" },
  { value: "supabase-auth", label: "Supabase Auth" },
];

const APP_TYPES_THAT_NEED_DATA: ProjectType[] = ["dashboard", "pos", "ecommerce", "lms", "saas"];

const formatName = (value: string) => {
  const map: Record<string, string> = {
    nextjs: "Next.js",
    "react-vite": "React",
    fastapi: "FastAPI",
    "next-api": "Next.js API",
    none: "None",
    supabase: "Supabase",
    neondb: "Neon DB",
    mongodb: "MongoDB",
    clerk: "Clerk",
    "supabase-auth": "Supabase Auth",
  };

  return map[value] ?? value;
};

const getRecommendation = (answers: DiscoveryAnswers): Recommendation => {
  const databaseRequired =
    answers.needsPersistence || answers.hasUsers || APP_TYPES_THAT_NEED_DATA.includes(answers.projectType);

  return {
    databaseRequired,
    databaseReason: databaseRequired
      ? "Your workflow requires persistent or shared data, so a database is recommended."
      : "This can stay static for now. You can skip the database and add one later.",
    suggested: {
      frontend: answers.projectType === "portfolio" || answers.projectType === "api" ? "react-vite" : "nextjs",
      backend: answers.projectType === "api" || answers.needsRealtime || answers.needsPayments ? "fastapi" : "next-api",
      database: databaseRequired ? (answers.projectType === "blog" ? "mongodb" : "neondb") : "none",
      auth: answers.hasUsers ? "clerk" : "none",
    },
  };
};

const getVsCodeApi = (): VsCodeAPI | null => {
  const maybeAcquire = (globalThis as { acquireVsCodeApi?: () => VsCodeAPI }).acquireVsCodeApi;
  if (typeof maybeAcquire !== "function") return null;

  try {
    return maybeAcquire();
  } catch {
    return null;
  }
};

export default function App() {
  const [answers, setAnswers] = useState<DiscoveryAnswers>({
    projectType: "saas",
    hasUsers: true,
    needsPersistence: true,
    needsRealtime: false,
    needsPayments: false,
    wantsAIAssistant: true,
  });
  const [config, setConfig] = useState<StackConfig>({
    frontend: "nextjs",
    backend: "fastapi",
    database: "neondb",
    auth: "clerk",
  });
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const vscode = useMemo(() => getVsCodeApi(), []);
  const recommendation = useMemo(() => getRecommendation(answers), [answers]);
  const steps = ["Discovery", "Recommendation", "Stack", "Review"];

  const updateAnswers = useCallback(<K extends keyof DiscoveryAnswers>(key: K, value: DiscoveryAnswers[K]) => {
    setAnswers((previous) => ({ ...previous, [key]: value }));
  }, []);

  const updateConfig = useCallback(<K extends keyof StackConfig>(key: K, value: StackConfig[K]) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  }, []);

  const applyRecommendation = useCallback(() => {
    setConfig(recommendation.suggested);
  }, [recommendation]);

  const goToNextStep = useCallback(() => {
    setCurrentStep((previous) => (Math.min(previous + 1, 4) as 1 | 2 | 3 | 4));
  }, []);

  const goToPreviousStep = useCallback(() => {
    setCurrentStep((previous) => (Math.max(previous - 1, 1) as 1 | 2 | 3 | 4));
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((previous) => {
      const next = !previous;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  const handleGenerate = useCallback(() => {
    const payload: GenerateMessage = {
      command: "generate",
      answers,
      config,
      recommendation,
    };

    if (vscode) {
      vscode.postMessage(payload);
      return;
    }

    console.log("[Browser Test] Payload:", payload);
  }, [answers, config, recommendation, vscode]);

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary">3hirdGen</p>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">3rd Generation Architect</h1>
              <p className="max-w-3xl text-lg text-muted-foreground">
                An AI-assisted architect for generating modern web app scaffolds. Answer a few questions, and get a ready-to-go codebase tailored to your needs. Powered by GPT-4 and trained on best practices from top open-source projects.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={toggleTheme} className="shrink-0">
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
              {isDark ? "Light" : "Dark"}
            </Button>
          </div>
        </motion.header>

        <section className="space-y-3">
          <div className="flex items-center gap-3">
            {steps.map((label, index) => {
              const stepNumber = (index + 1) as 1 | 2 | 3 | 4;
              const isActive = currentStep === stepNumber;
              const isComplete = currentStep > stepNumber;

              return (
                <div key={label} className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={stepNumber > currentStep}
                    onClick={() => setCurrentStep(stepNumber)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold transition ${
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : isComplete
                          ? "border-primary/40 bg-primary/20 text-primary"
                          : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    {stepNumber}
                  </button>
                  <span className={`text-sm ${isActive ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
                  {index < steps.length - 1 && <Separator className="w-8" />}
                </div>
              );
            })}
          </div>

          <motion.div
            key={currentStep}
            initial={{ width: 0 }}
            animate={{ width: `${(currentStep / 4) * 100}%` }}
            transition={{ duration: 0.3 }}
            className="h-1 rounded-full bg-primary"
          />
        </section>

        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <motion.section
              key="step-1"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Layers3 className="size-5 text-primary" />
                    Project Discovery
                  </CardTitle>
                  <CardDescription>Define the app type and feature requirements before stack selection.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="project-type">What are you building?</Label>
                    <Select value={answers.projectType} onValueChange={(value) => updateAnswers("projectType", value as ProjectType)}>
                      <SelectTrigger id="project-type">
                        <SelectValue placeholder="Choose project type" />
                      </SelectTrigger>
                      <SelectContent>
                        {PROJECT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Label className="rounded-md border border-border p-3" htmlFor="has-users">
                      <Checkbox
                        id="has-users"
                        checked={answers.hasUsers}
                        onCheckedChange={(checked) => updateAnswers("hasUsers", Boolean(checked))}
                      />
                      User accounts and login
                    </Label>

                    <Label className="rounded-md border border-border p-3" htmlFor="needs-persistence">
                      <Checkbox
                        id="needs-persistence"
                        checked={answers.needsPersistence}
                        onCheckedChange={(checked) => updateAnswers("needsPersistence", Boolean(checked))}
                      />
                      Persistent records
                    </Label>

                    <Label className="rounded-md border border-border p-3" htmlFor="needs-realtime">
                      <Checkbox
                        id="needs-realtime"
                        checked={answers.needsRealtime}
                        onCheckedChange={(checked) => updateAnswers("needsRealtime", Boolean(checked))}
                      />
                      Real-time updates
                    </Label>

                    <Label className="rounded-md border border-border p-3" htmlFor="needs-payments">
                      <Checkbox
                        id="needs-payments"
                        checked={answers.needsPayments}
                        onCheckedChange={(checked) => updateAnswers("needsPayments", Boolean(checked))}
                      />
                      Payments and billing
                    </Label>
                  </div>

                  <Label className="rounded-md border border-border p-3" htmlFor="wants-ai">
                    <Checkbox
                      id="wants-ai"
                      checked={answers.wantsAIAssistant}
                      onCheckedChange={(checked) => updateAnswers("wantsAIAssistant", Boolean(checked))}
                    />
                    Use AI assistant for scaffold generation
                  </Label>

                  <div className="flex justify-end">
                    <Button onClick={goToNextStep}>Next: Recommendation</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.section>
          )}

          {currentStep === 2 && (
            <motion.section
              key="step-2"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
            >
              <Card className="border-primary/30 bg-primary/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Sparkles className="size-5 text-primary" />
                    Recommendation
                  </CardTitle>
                  <CardDescription>Based on your answers, here is a practical default stack.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p>
                    Database required: <span className="font-semibold">{recommendation.databaseRequired ? "Yes" : "No"}</span>
                  </p>
                  <p className="text-muted-foreground">{recommendation.databaseReason}</p>
                  <p className="text-sm">
                    Suggested stack: {formatName(recommendation.suggested.frontend)} + {formatName(recommendation.suggested.backend)} +{" "}
                    {formatName(recommendation.suggested.database)} + {formatName(recommendation.suggested.auth)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={applyRecommendation}>
                      Apply Suggested Stack
                    </Button>
                    <Button variant="ghost" onClick={goToPreviousStep}>
                      Back
                    </Button>
                    <Button onClick={goToNextStep}>Next: Stack</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.section>
          )}

          {currentStep === 3 && (
            <motion.section
              key="step-3"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">Final Stack Selection</CardTitle>
                  <CardDescription>Adjust anything before generating the payload.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Frontend</Label>
                    <Select value={config.frontend} onValueChange={(value) => updateConfig("frontend", value as Frontend)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FRONTEND_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Backend API</Label>
                    <Select value={config.backend} onValueChange={(value) => updateConfig("backend", value as Backend)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BACKEND_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Database</Label>
                    <Select value={config.database} onValueChange={(value) => updateConfig("database", value as Database)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DATABASE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Authentication</Label>
                    <Select value={config.auth} onValueChange={(value) => updateConfig("auth", value as Auth)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AUTH_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2 flex gap-2">
                    <Button variant="ghost" onClick={goToPreviousStep}>
                      Back
                    </Button>
                    <Button onClick={goToNextStep}>Next: Review</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.section>
          )}

          {currentStep === 4 && (
            <motion.section
              key="step-4"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <BrainCircuit className="size-5 text-primary" />
                    Review and Generate
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">Payload Preview</p>
                  <p>
                    {formatName(config.frontend)} + {formatName(config.backend)} + {formatName(config.database)} + {formatName(config.auth)}
                  </p>
                  <p>AI Assistant: {answers.wantsAIAssistant ? "Enabled" : "Disabled"}</p>
                  <p>Project Type: {answers.projectType}</p>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={goToPreviousStep}>
                      Back
                    </Button>
                    <Button onClick={handleGenerate}>Generate Architecture</Button>
                  </div>
                  {!vscode && <p className="text-sm text-muted-foreground">Running in browser mode. Check console for output payload.</p>}
                </CardContent>
              </Card>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}