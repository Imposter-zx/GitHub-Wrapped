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
                className="group flex h-7 w-full items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C7F36B] rounded-full"
              >
                <span
                  className={`h-1.5 w-full rounded-full transition-all duration-200 ${
                    isCurrent
                      ? "bg-[#C7F36B] shadow-[0_0_12px_rgba(199,243,107,0.55)]"
                      : isCompleted
                        ? "bg-[#9B83FF]/70 group-hover:bg-[#9B83FF]"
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
