// Decoration: a rising sun over rolling green fields (same idea as the logo)
export default function FieldArt({ className = "" }) {
  return (
    <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <circle cx="300" cy="62" r="34" fill="#fbbf24" opacity="0.9" />
      <circle cx="300" cy="62" r="50" fill="#fbbf24" opacity="0.18" />
      <path d="M0 78 Q120 40 240 70 T400 60 V140 H0Z" fill="#86efac" />
      <path d="M0 96 Q140 66 260 92 T400 84 V140 H0Z" fill="#22c55e" />
      <path d="M0 112 Q150 90 280 110 T400 104 V140 H0Z" fill="#15803d" />
      <path d="M0 124 Q150 106 280 122 T400 118" stroke="#bbf7d0" strokeWidth="3" fill="none" opacity="0.7" />
      {/* a few sprouts */}
      <g fill="#166534">
        <path d="M60 92 c0-8 -6-12 -12-12 c1 7 6 11 12 12Z" />
        <path d="M60 92 c0-9 6-14 13-14 c-1 8 -7 13 -13 14Z" />
        <path d="M180 80 c0-7 -5-11 -11-11 c1 6 5 10 11 11Z" />
        <path d="M180 80 c0-8 5-12 12-12 c-1 7 -6 11 -12 12Z" />
      </g>
    </svg>
  );
}
