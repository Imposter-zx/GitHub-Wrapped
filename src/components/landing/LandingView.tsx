"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, LockOpen, ShieldCheck, Activity } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { SignalField } from "@/components/visual/SignalField";
import { SignalMark } from "@/components/visual/SignalMark";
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

const OBSERVATORY_CAPABILITIES = [
  {
    index: "01",
    accent: "#C7F36B",
    title: "Commit Trail & Rhythm",
    description:
      "Monthly cadence, weekday distribution, and Observed Public Commit Streaks across default branches.",
  },
  {
    index: "02",
    accent: "#9B83FF",
    title: "Repository Footprint",
    description:
      "Owned vs. external repositories, newly created non-fork projects, and current popularity snapshots.",
  },
  {
    index: "03",
    accent: "#9B83FF",
    title: "Tech DNA",
    description:
      "Byte-weighted current language distribution across inspected public repositories.",
  },
  {
    index: "04",
    accent: "#FF927D",
    title: "Collaboration Network",
    description:
      "Public pull requests opened, pull requests merged, and issues filed—kept strictly separate.",
  },
  {
    index: "05",
    accent: "#C7F36B",
    title: "Verified Achievements",
    description:
      "Deterministic threshold milestones that stay unverified whenever incomplete data could alter the outcome.",
  },
  {
    index: "06",
    accent: "#FF927D",
    title: "Full Methodology",
    description:
      "Every metric exposes its exact API source, UTC window, and completeness status.",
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
    <div className="relative min-h-screen observatory-grid">
      {/* Subtle atmospheric top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_0%,rgba(155,131,255,0.14),transparent)]"
      />

      {/* Header */}
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
        <a
          href="#"
          className="flex shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap"
        >
          <SignalMark className="h-7 w-7 sm:h-8 sm:w-8" />
          <span className="tracking-tight">GitHub Replay</span>
        </a>

        <nav
          aria-label="Primary"
          className="flex items-center gap-3.5 sm:gap-7 font-mono text-[10px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.14em] whitespace-nowrap"
        >
          <a
            href="#how-it-works"
            className="text-[var(--text-secondary)] hover:text-[#C7F36B] transition-colors"
          >
            How it works
          </a>
          <a
            href="#features"
            className="text-[var(--text-secondary)] hover:text-[#C7F36B] transition-colors"
          >
            Features
          </a>
          <a
            href="#about"
            className="text-[var(--text-secondary)] hover:text-[#C7F36B] transition-colors"
          >
            About
          </a>
        </nav>
      </header>

      <main className="relative mx-auto w-full max-w-6xl px-6 pb-24">
        {/* Hero: The Signal Field */}
        <section className="grid grid-cols-1 items-center gap-12 py-10 sm:py-16 lg:grid-cols-[1.18fr_0.82fr]">
          <motion.div
            initial={prefersReduced || serverError ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.3 }}
            className="space-y-7"
          >
            <div className="inline-flex items-center gap-2.5 border-l-2 border-[#C7F36B] pl-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
              <span>Digital Observatory</span>
              <span className="text-[var(--text-muted)]">•</span>
              <span className="text-[#C7F36B]">No Login Required</span>
            </div>

            <h1 className="text-[clamp(2.65rem,6vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.04em] text-[var(--text-primary)]">
              Your GitHub year.
              <br />
              <span className="text-[#C7F36B]">Written in code.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Every commit, repository, collaboration, and language signal—distilled
              into a six-chapter interactive replay from public GitHub activity.
            </p>

            {/* Command Bar Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-3 shadow-2xl sm:p-4"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="flex-1">
                  <label htmlFor="github-username" className="sr-only">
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
                    aria-describedby={
                      activeError ? "replay-form-error" : undefined
                    }
                    className="min-h-12 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#C7F36B] focus:outline-none"
                  />
                </div>

                <div className="sm:w-36">
                  <label htmlFor="replay-year" className="sr-only">
                    Select year
                  </label>
                  <select
                    id="replay-year"
                    name="year"
                    value={selectedYear}
                    disabled={isSubmitting}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="min-h-12 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[#C7F36B] focus:outline-none"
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
                  <span>
                    {isSubmitting ? "Generating..." : "Generate Replay"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-[var(--text-muted)]">
                <span>
                  {selectedYear === currentYear
                    ? `${currentYear} YTD: Jan 1 UTC through collection time.`
                    : `Full-year UTC window for ${selectedYear} (public data only).`}
                </span>
                <span className="text-[var(--text-secondary)]">
                  Your year in code. Replayed.
                </span>
              </div>

              {activeError && (
                <p
                  id="replay-form-error"
                  role="alert"
                  className="mt-3 rounded-[var(--radius-sm)] border border-[#FF927D]/40 bg-[#FF927D]/10 px-3.5 py-2.5 text-xs text-[#ffd2c9]"
                >
                  {activeError}
                </p>
              )}
            </form>
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: prefersReduced ? 0 : 0.45, delay: 0.08 }}
          >
            <SignalField />
          </motion.div>
        </section>

        {/* How it works — Editorial hairline strip */}
        <section
          id="how-it-works"
          className="border-t border-[var(--border-subtle)] py-14"
        >
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#C7F36B]">
              01 // Process
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Three steps, zero authorization
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                step: "STEP 01",
                title: "Enter a GitHub username",
                body: "Submit any public profile handle and pick any year from 2008 to the current year.",
              },
              {
                step: "STEP 02",
                title: "Analyze public signals",
                body: "The server queries official GitHub REST endpoints with strict UTC boundaries and completeness states.",
              },
              {
                step: "STEP 03",
                title: "Replay the developer's year",
                body: "Step through six interactive stories with full methodology and zero fabricated numbers.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="border-t border-[var(--border-strong)] pt-5 space-y-2"
              >
                <span className="font-mono text-[11px] tracking-[0.2em] text-[#9B83FF]">
                  {item.step}
                </span>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Features — Editorial index rows */}
        <section
          id="features"
          className="border-t border-[var(--border-subtle)] py-14"
        >
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#9B83FF]">
              02 // Observatory Modules
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Built for accuracy and storytelling
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {OBSERVATORY_CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                className="flex items-start gap-4 border-b border-[var(--border-subtle)] py-5"
              >
                <span
                  className="mt-0.5 font-mono text-xs font-semibold"
                  style={{ color: cap.accent }}
                >
                  {cap.index}
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {cap.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {cap.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy & Data Transparency */}
        <section
          id="about"
          className="mt-6 rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-10"
        >
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-[#C7F36B]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Privacy & Data Transparency</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Public data only. Never fabricated.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                GitHub Replay never asks for your login, OAuth consent, or
                personal access tokens. When a GitHub API quota or historical
                limitation prevents complete collection, we display the exact
                completeness state instead of guessing or substituting zero.
              </p>
            </div>

            <ul className="space-y-3 font-mono text-xs text-[var(--text-secondary)]">
              <li className="flex items-center gap-2.5">
                <LockOpen className="h-4 w-4 text-[#9B83FF]" aria-hidden="true" />
                <span>No login or GitHub authorization required</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#C7F36B]" aria-hidden="true" />
                <span>Private repositories and private commits excluded</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Activity className="h-4 w-4 text-[#FF927D]" aria-hidden="true" />
                <span>Every metric documents source, UTC period, and limits</span>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] px-6 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 font-mono text-xs text-[var(--text-muted)]">
          <span>GitHub Replay — Your year in code. Replayed.</span>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/privacy"
              className="text-[var(--text-secondary)] underline hover:text-white"
            >
              Privacy & Data
            </a>
            <span>
              Official public{" "}
              <a
                href="https://docs.github.com/rest"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] underline hover:text-white"
              >
                GitHub REST API
              </a>
              . Not affiliated with GitHub, Inc.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
