"use client";

import { useState, type FormEvent } from "react";
import {
  Activity,
  Award,
  Code2,
  FolderGit2,
  GitPullRequest,
  LockOpen,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/Button";
import {
  getSupportedYears,
  normalizeUsernameInput,
  usernameInputSchema,
} from "@/lib/api/replay-client";

interface LandingViewProps {
  onSubmit: (username: string, year: number) => void;
  isSubmitting: boolean;
  serverError: string | null;
  currentYear?: number;
}

const FEATURES = [
  {
    icon: Activity,
    title: "Developer Activity",
    description:
      "Monthly cadence, weekday rhythm, and observed public commit streaks on default branches.",
  },
  {
    icon: FolderGit2,
    title: "Repository Insights",
    description:
      "Owned vs. external repositories, newly launched projects, and current popularity snapshots.",
  },
  {
    icon: Code2,
    title: "Programming Languages",
    description:
      "Byte-weighted current language distribution across inspected public repositories.",
  },
  {
    icon: GitPullRequest,
    title: "Open-Source Collaboration",
    description:
      "Pull requests opened, merged, and issues filed—kept strictly separate.",
  },
  {
    icon: Award,
    title: "Verified Achievements",
    description:
      "Transparent, threshold-based milestones that never unlock on incomplete data.",
  },
  {
    icon: Sparkles,
    title: "Personalized Annual Stories",
    description:
      "Six interactive editorial slides with full methodology and completeness transparency.",
  },
] as const;

export function LandingView({
  onSubmit,
  isSubmitting,
  serverError,
  currentYear = 2026,
}: LandingViewProps) {
  const years = getSupportedYears(currentYear);
  const prefersReduced = useReducedMotion();

  const [rawUsername, setRawUsername] = useState("");
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const normalized = normalizeUsernameInput(rawUsername);
    const parsed = usernameInputSchema.safeParse(normalized);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Invalid GitHub username."
      );
      return;
    }

    if (!years.includes(selectedYear)) {
      setValidationError("Please select a valid year.");
      return;
    }

    setValidationError(null);
    onSubmit(parsed.data, selectedYear);
  };

  const activeError = validationError ?? serverError;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.22),_transparent_55%)]">
      {/* Header Navigation */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <a
          href="#"
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 text-xs font-mono text-white">
            GR
          </span>
          <span>GitHub Replay</span>
        </a>

        <nav aria-label="Primary" className="flex items-center gap-6 text-sm">
          <a
            href="#how-it-works"
            className="text-[var(--text-secondary)] hover:text-white transition-colors"
          >
            How it works
          </a>
          <a
            href="#features"
            className="text-[var(--text-secondary)] hover:text-white transition-colors"
          >
            Features
          </a>
          <a
            href="#about"
            className="text-[var(--text-secondary)] hover:text-white transition-colors"
          >
            About
          </a>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 pb-20">
        {/* Hero */}
        <section className="py-12 sm:py-20">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.35 }}
            className="mx-auto max-w-3xl text-center space-y-6"
          >
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-violet-300">
              Your year in code. Replayed.
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]">
              Your GitHub year.
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                Replayed.
              </span>
            </h1>
            <p className="mx-auto max-w-2xl text-base text-[var(--text-secondary)] sm:text-lg">
              Discover the projects, commits, languages, and open-source
              activity that shaped your year.
            </p>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mx-auto mt-8 max-w-2xl rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-2xl sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex-1 text-left">
                  <label
                    htmlFor="github-username"
                    className="sr-only"
                  >
                    GitHub username
                  </label>
                  <input
                    id="github-username"
                    name="username"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="github.com/username"
                    value={rawUsername}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      setRawUsername(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    aria-invalid={Boolean(activeError)}
                    aria-describedby={activeError ? "replay-form-error" : undefined}
                    className="min-h-12 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-sm text-white placeholder:text-[var(--text-muted)] focus:border-violet-400 focus:outline-none"
                  />
                </div>

                <div className="sm:w-36 text-left">
                  <label htmlFor="replay-year" className="sr-only">
                    Select year
                  </label>
                  <select
                    id="replay-year"
                    name="year"
                    value={selectedYear}
                    disabled={isSubmitting}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="min-h-12 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y === currentYear ? `${y} (YTD)` : y}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="sm:shrink-0"
                >
                  {isSubmitting ? "Generating..." : "Generate Replay"}
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-left text-xs text-[var(--text-muted)]">
                <span>
                  {selectedYear === currentYear
                    ? `${currentYear} reports cover January 1 UTC through today (year-to-date).`
                    : `Full-year UTC report for ${selectedYear} (public GitHub activity only).`}
                </span>
                <span>No login or token required</span>
              </div>

              {activeError && (
                <p
                  id="replay-form-error"
                  role="alert"
                  className="mt-3 rounded-[var(--radius-sm)] border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-left text-xs text-rose-200"
                >
                  {activeError}
                </p>
              )}
            </form>
          </motion.div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-12 space-y-6">
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
              How it works
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Three steps, zero authorization
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Enter a GitHub username",
                body: "Pick any public GitHub profile and any year from 2008 to today.",
              },
              {
                step: "02",
                title: "Analyze publicly accessible data",
                body: "Our backend queries official GitHub REST endpoints with strict completeness tracking.",
              },
              {
                step: "03",
                title: "Replay the developer's year",
                body: "Explore six interactive story slides with transparent methodology and zero invented stats.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2"
              >
                <span className="font-mono text-xs font-semibold text-violet-400">
                  {item.step}
                </span>
                <h3 className="text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-12 space-y-6">
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              Features
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Built for accuracy and storytelling
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    {f.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy & Data Transparency */}
        <section
          id="about"
          className="mt-8 rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Privacy & Data Transparency</span>
              </div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Public data only. Never fabricated.
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                GitHub Replay never asks for your login, OAuth consent, or
                personal access tokens. When a GitHub API quota or historical
                limitation prevents complete collection, we display the exact
                completeness state instead of guessing or showing zero.
              </p>
            </div>

            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              <li className="flex items-center gap-2">
                <LockOpen className="h-4 w-4 text-violet-400" aria-hidden="true" />
                <span>No login or GitHub authorization required</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Private repositories and private commits excluded</span>
              </li>
              <li className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <span>Every metric includes source, period, and limitations</span>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] px-6 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <span>GitHub Replay — Your year in code. Replayed.</span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/privacy"
              className="text-[var(--text-secondary)] underline hover:text-white"
            >
              Privacy & Data
            </a>
            <span>
              Uses official public{" "}
              <a
                href="https://docs.github.com/rest"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] underline hover:text-white"
              >
                GitHub REST API
              </a>{" "}
              endpoints. Not affiliated with GitHub, Inc.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
