export function SignalMark({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="18"
        cy="18"
        r="15.5"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="1.25"
      />
      <path
        d="M18 4.5A13.5 13.5 0 0 1 31.5 18"
        stroke="#C7F36B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 31.5A13.5 13.5 0 0 1 4.5 18"
        stroke="#9B83FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="4" fill="#F1F4EB" />
      <circle cx="29" cy="11" r="2.2" fill="#FF927D" />
    </svg>
  );
}
