"use client";

interface StoryProgressProps {
  total: number;
  currentIndex: number;
  labels: readonly string[];
  onSelect: (index: number) => void;
}

export function StoryProgress({
  total,
  currentIndex,
  labels,
  onSelect,
}: StoryProgressProps) {
  return (
    <nav aria-label="Story progress" className="w-full">
      <ol className="grid grid-cols-6 gap-2">
        {Array.from({ length: total }, (_, idx) => {
          const isCurrent = idx === currentIndex;
          const isCompleted = idx < currentIndex;
          return (
            <li key={idx}>
              <button
                type="button"
                onClick={() => onSelect(idx)}
                aria-label={`Go to story ${idx + 1}: ${labels[idx] ?? ""}`}
                aria-current={isCurrent ? "step" : undefined}
                className="group flex h-6 w-full items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-violet-400 rounded-full"
              >
                <span
                  className={`h-1.5 w-full rounded-full transition-colors duration-200 ${
                    isCurrent
                      ? "bg-violet-400 shadow-[0_0_12px_rgba(167,139,250,0.65)]"
                      : isCompleted
                        ? "bg-violet-500/55 group-hover:bg-violet-400/80"
                        : "bg-white/15 group-hover:bg-white/30"
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
