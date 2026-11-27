// Kheto logo mark: field rows, a gur-coloured sun, a new sprout (same as public/icon.svg)
export default function LogoMark({ size = 36, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect width="120" height="120" rx="28" fill="#15803d" />
      <circle cx="60" cy="50" r="24" fill="#f59e0b" />
      <path d="M0 70 Q60 52 120 70 V120 H0Z" fill="#166534" />
      <path d="M0 82 Q60 66 120 82" stroke="#4ade80" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M0 96 Q60 82 120 96" stroke="#86efac" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M0 110 Q60 98 120 110" stroke="#bbf7d0" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M60 74 V54" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M60 60 C60 50 52 44 42 43 C43 53 50 59 60 60Z" fill="#fff" />
      <path d="M60 56 C60 45 68 38 79 37 C78 48 71 55 60 56Z" fill="#dcfce7" />
      <rect x="1.5" y="1.5" width="117" height="117" rx="26.5" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
    </svg>
  );
}
