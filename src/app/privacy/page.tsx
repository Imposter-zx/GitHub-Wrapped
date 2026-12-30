import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy & Data Transparency",
  description:
    "How GitHub Replay collects, caches, and presents publicly accessible GitHub profile data.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16 space-y-8">
      <div className="space-y-2">
        <Link
          href="/"
          className="text-xs font-mono uppercase tracking-[0.2em] text-violet-300 hover:text-white"
        >
          ← Back to GitHub Replay
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Privacy & Data Transparency
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Plain-language summary of how GitHub Replay handles public GitHub
          information.
        </p>
      </div>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <h2 className="text-base font-semibold text-white">
          1. Public GitHub Data Only
        </h2>
        <p>
          When you submit a GitHub username and year, GitHub Replay queries
          publicly accessible GitHub REST API endpoints for that account&apos;s
          public profile metadata, public organizations, public repositories,
          publicly indexed authored commits, public pull requests, public
          issues, repository languages, and owned non-fork repository star
          history. Private repositories and private contributions are never
          accessed.
        </p>
      </section>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <h2 className="text-base font-semibold text-white">
          2. No Login, OAuth, or Visitor Tokens
        </h2>
        <p>
          GitHub Replay does not require user registration, GitHub OAuth sign-in,
          or visitor-supplied GitHub tokens.
        </p>
      </section>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <h2 className="text-base font-semibold text-white">
          3. Temporary Server-Side Caching
        </h2>
        <p>
          To protect shared GitHub API rate limits and avoid duplicate upstream
          requests, generated datasets and public repository lookups are cached
          temporarily in server memory:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Public profile snapshots: 15 minutes (900 seconds).</li>
          <li>Public repository lists: 30 minutes (1,800 seconds).</li>
          <li>Current-year datasets: 30 minutes (1,800 seconds).</li>
          <li>Repository language snapshots: 6 hours (21,600 seconds).</li>
          <li>Finalized historical-year datasets: 24 hours (86,400 seconds).</li>
        </ul>
        <p>
          Rate-limited or unavailable core responses are not cached. No
          persistent database is used.
        </p>
      </section>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <h2 className="text-base font-semibold text-white">
          4. Analytics & Tracking
        </h2>
        <p>
          GitHub Replay does not embed third-party advertising trackers or
          behavioral analytics SDKs. Server logs record operational metadata
          (request ID, requested username/year, latency, cache hit/miss, and
          data-quality status) without storing secrets.
        </p>
      </section>

      <p className="text-xs text-[var(--text-muted)]">
        Note: This document describes actual application behavior for operator
        transparency and has not undergone formal legal review.
      </p>
    </main>
  );
}
