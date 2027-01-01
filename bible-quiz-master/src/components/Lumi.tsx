/** Lumi, the little oil lamp who guides players ("Thy word is a lamp unto my feet"). Decorative. */
export function Lumi({ className = "h-24 w-24" }: { className?: string }) {
  const e = "#2A1C5E";
  return (
    <svg aria-hidden viewBox="0 0 120 130" className={className}>
      <g transform="translate(-42,6)" stroke={e} strokeWidth="4" strokeLinejoin="round">
        <path d="M62 4c3 13 19 18 19 34a19 19 0 0 1-38 0c0-9 5-14 9-18 0 6 2 9 5 10-2-10 0-19 5-26z" fill="#FF8A2F" />
        <path d="M62 28c7 6 9 10 9 15a9 9 0 0 1-18 0c0-5 6-8 9-15z" fill="#FFE36B" stroke="none" />
      </g>
      <path d="M98 74c18-10 24 6 16 15-5 6-12 8-20 6" fill="none" stroke={e} strokeWidth="11" strokeLinecap="round" />
      <path d="M98 74c18-10 24 6 16 15-5 6-12 8-20 6" fill="none" stroke="#F0A92A" strokeWidth="5" strokeLinecap="round" />
      <g stroke={e} strokeWidth="4" strokeLinejoin="round">
        <ellipse cx="68" cy="56" rx="17" ry="7" fill="#E09A00" />
        <circle cx="68" cy="47" r="5" fill="#FFC53D" />
        <path d="M4 63c14-1 24 1 36-4 10-4 44-7 58 5s10 34-10 45c-14 8-36 8-50-1S22 82 14 76 4 69 4 63z" fill="#FFC53D" />
        <path d="M46 111h36l8 14H38z" fill="#E09A00" />
      </g>
      <g fill={e}>
        <ellipse cx="52" cy="80" rx="7.5" ry="9.5" />
        <ellipse cx="80" cy="80" rx="7.5" ry="9.5" />
      </g>
      <circle cx="55" cy="76" r="3" fill="#fff" />
      <circle cx="83" cy="76" r="3" fill="#fff" />
      <path d="M55 93q11 10 22 0" fill="none" stroke={e} strokeWidth="4" strokeLinecap="round" />
      <circle cx="40" cy="91" r="5" fill="#FF8A8A" />
      <circle cx="92" cy="91" r="5" fill="#FF8A8A" />
    </svg>
  );
}
