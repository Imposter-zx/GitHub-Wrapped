"use client";

import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const LANG_COLORS = [
  "#8b5cf6",
  "#22d3ee",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#6366f1",
];

export function MonthlyCommitsChart({
  data,
}: {
  data: Array<{ month: string; commits: number }>;
}) {
  const shortData = data.map((d) => ({
    month: d.month.slice(0, 3),
    commits: d.commits,
  }));

  return (
    <div
      className="h-56 w-full"
      role="img"
      aria-label="Bar chart of publicly indexed authored commits by month"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={shortData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <XAxis
            dataKey="month"
            stroke="#7c839e"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#7c839e"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(139, 92, 246, 0.12)" }}
            contentStyle={{
              backgroundColor: "#151724",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "10px",
              color: "#f5f6fa",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="commits"
            name="Indexed commits"
            fill="#8b5cf6"
            radius={[6, 6, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeekdayCommitsChart({
  data,
}: {
  data: Array<{ weekday: string; commits: number }>;
}) {
  const shortData = data.map((d) => ({
    weekday: d.weekday.slice(0, 3),
    commits: d.commits,
  }));

  return (
    <div
      className="h-44 w-full"
      role="img"
      aria-label="Bar chart of publicly indexed authored commits by UTC weekday"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={shortData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <XAxis
            dataKey="weekday"
            stroke="#7c839e"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#7c839e"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(34, 211, 238, 0.12)" }}
            contentStyle={{
              backgroundColor: "#151724",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "10px",
              color: "#f5f6fa",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="commits"
            name="Indexed commits"
            fill="#22d3ee"
            radius={[5, 5, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PullRequestChart({
  prsCreated,
  prsMerged,
  issuesCreated,
}: {
  prsCreated: number;
  prsMerged: number;
  issuesCreated: number;
}) {
  const data = [
    { name: "PRs Opened", count: prsCreated, fill: "#8b5cf6" },
    { name: "PRs Merged", count: prsMerged, fill: "#10b981" },
    { name: "Issues Opened", count: issuesCreated, fill: "#22d3ee" },
  ];

  return (
    <div
      className="h-48 w-full"
      role="img"
      aria-label="Comparison chart of public pull requests opened, pull requests merged, and issues opened"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <XAxis
            dataKey="name"
            stroke="#7c839e"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#7c839e"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.06)" }}
            contentStyle={{
              backgroundColor: "#151724",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "10px",
              color: "#f5f6fa",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LanguageDonutChart({
  data,
}: {
  data: Array<{ language: string; bytes: number; percentage: number }>;
}) {
  const top = data.slice(0, 6);

  return (
    <div
      className="h-52 w-full"
      role="img"
      aria-label="Donut chart of current language distribution by bytes across inspected public repositories"
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={top}
            dataKey="bytes"
            nameKey="language"
            innerRadius={52}
            outerRadius={80}
            paddingAngle={3}
            isAnimationActive={false}
          >
            {top.map((entry, idx) => (
              <Cell
                key={entry.language}
                fill={LANG_COLORS[idx % LANG_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(val, name) => [
              `${Number(val ?? 0).toLocaleString("en-US")} bytes`,
              String(name),
            ]}
            contentStyle={{
              backgroundColor: "#151724",
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: "10px",
              color: "#f5f6fa",
              fontSize: "12px",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyActivityHeatmap({
  dailyActivity,
  year,
}: {
  dailyActivity: Array<{ date: string; commits: number }>;
  year: number;
}) {
  const countMap = new Map(dailyActivity.map((d) => [d.date, d.commits]));
  const maxCommits = Math.max(
    1,
    ...dailyActivity.map((d) => d.commits)
  );

  // Build 12 monthly strips of observed UTC commit days
  const months = Array.from({ length: 12 }, (_, m) => {
    const daysInMonth = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const cells = Array.from({ length: daysInMonth }, (_, d) => {
      const dateStr = `${year}-${String(m + 1).padStart(2, "0")}-${String(
        d + 1
      ).padStart(2, "0")}`;
      const count = countMap.get(dateStr) ?? 0;
      return { dateStr, count };
    });
    return { month: m + 1, cells };
  });

  const getCellColor = (count: number) => {
    if (count === 0) return "bg-white/6";
    const ratio = count / maxCommits;
    if (ratio >= 0.75) return "bg-violet-400";
    if (ratio >= 0.45) return "bg-violet-500/80";
    if (ratio >= 0.2) return "bg-violet-600/70";
    return "bg-violet-800/70";
  };

  return (
    <div
      className="space-y-2"
      role="img"
      aria-label={`Observed public commit activity grid for ${year}`}
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
        {months.map((m) => (
          <div key={m.month} className="space-y-1">
            <p className="font-mono text-[10px] text-[var(--text-muted)]">
              {new Date(Date.UTC(year, m.month - 1, 1)).toLocaleString("en-US", {
                month: "short",
                timeZone: "UTC",
              })}
            </p>
            <div className="grid grid-cols-7 gap-1">
              {m.cells.map((c) => (
                <div
                  key={c.dateStr}
                  title={`${c.dateStr}: ${c.count} indexed commits`}
                  className={`h-2.5 w-2.5 rounded-[2px] ${getCellColor(c.count)}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[var(--text-muted)]">
        Observed Public Commit Activity (default branches via GitHub Search; not
        GitHub&apos;s official Contribution Calendar).
      </p>
    </div>
  );
}
