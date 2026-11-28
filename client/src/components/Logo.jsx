// "Das Blattl": a leaf (Blatt) whose veins double as lines of text.
// Colors come from the theme variables, so it follows light/dark mode.
// Same shape as public/favicon.svg – change both together.
export default function Logo({ size = 32 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M24 3C40 10 43 28 24 45C5 28 8 10 24 3Z" fill="var(--primary)" />
      <path
        d="M24 11V45M24 19L31 15M24 26L33 21M24 33L30 29M24 22L17 18M24 29L15 25"
        fill="none"
        stroke="var(--surface)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
