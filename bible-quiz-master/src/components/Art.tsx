/**
 * Drawn game art, looked up by the emoji it stands in for, so data files keep a short readable key.
 * Decorative only: the text beside each picture carries the meaning.
 */
import type { ReactNode } from "react";

const E = "#2A1C5E";
const GOLD = "#FFD23F";
const ORANGE = "#FF9F1C";
const PINK = "#FF5F7E";
const BLUE = "#3F8CFF";
const PURPLE = "#8B5CF6";
const GREEN = "#52C93F";
const TEAL = "#12B5A5";
const CREAM = "#FFF7E2";
const BROWN = "#B8733A";
const SKIN = "#E8A76F";

const dot = (cx: number, cy: number, r = 1.6) => <circle cx={cx} cy={cy} r={r} fill={E} stroke="none" />;
const star = (fill: string) => <path d="m16 3 4 8.500 9 1-6.700 6.300 1.900 9.200L16 23.500 7.800 28l1.900-9.200L3 12.500l9-1z" fill={fill} />;
const medal = (fill: string, mark: ReactNode) => (
  <>
    <path d="M8 2h6l4 10h-6zM24 2h-6l-4 10h6z" fill={BLUE} />
    <circle cx="16" cy="20" r="10" fill={fill} />
    {mark}
  </>
);
const flame = (
  <>
    <path d="M16 2c2 7 10 9 10 18a10 10 0 0 1-20 0c0-5 3-7 5-10 0 3 1 5 3 5-1-5 0-9 2-13z" fill={ORANGE} />
    <path d="M16 16c3 3 5 5 5 8a5 5 0 0 1-10 0c0-3 3-5 5-8z" fill={GOLD} stroke="none" />
  </>
);
/** A smiling head: hair sits high so the eyes and smile stay clear; a beard runs round the jaw, below the mouth. */
const face = (cx: number, cy: number, r: number, hair: string, beard?: boolean) => (
  <>
    <circle cx={cx} cy={cy} r={r} fill={SKIN} />
    <path d={`M${cx - r} ${cy - r * 0.15}C${cx - r} ${cy - r * 1.4} ${cx + r} ${cy - r * 1.4} ${cx + r} ${cy - r * 0.15}Q${cx + r * 0.3} ${cy - r * 0.25} ${cx} ${cy - r * 0.65}Q${cx - r * 0.4} ${cy - r * 0.25} ${cx - r} ${cy - r * 0.15}z`} fill={hair} />
    {beard && <path d={`M${cx - r} ${cy + r * 0.1}C${cx - r} ${cy + r * 1.5} ${cx + r} ${cy + r * 1.5} ${cx + r} ${cy + r * 0.1}C${cx + r * 0.6} ${cy + r} ${cx - r * 0.6} ${cy + r} ${cx - r} ${cy + r * 0.1}z`} fill={hair} />}
    {dot(cx - r * 0.38, cy + r * 0.05, r * 0.12)}
    {dot(cx + r * 0.38, cy + r * 0.05, r * 0.12)}
    <path d={`M${cx - r * 0.35} ${cy + r * 0.42}q${r * 0.35} ${r * 0.34} ${r * 0.7} 0`} fill="none" strokeWidth={r / 7} />
  </>
);
const bolt = (fill: string) => <path d="M18 2 6 18h8l-2 12 14-18h-9z" fill={fill} />;
const book = (cover: string) => (
  <>
    <path d="M3 7c5-3 10-2 13 1 3-3 8-4 13-1v19c-5-2-10-1-13 2-3-3-8-4-13-2z" fill={cover} />
    <path d="M16 8v20M7 13h5M7 18h5M20 13h5M20 18h5" />
  </>
);

const ART: Record<string, ReactNode> = {
  "⭐": star(GOLD),
  "🔥": flame,
  "⚡": bolt(GOLD),
  "🌩️": (
    <>
      <path d="M8 18a6 6 0 0 1 1-12 8 8 0 0 1 15 2 5 5 0 0 1-1 10z" fill="#B9C6FF" />
      <path d="M17 15l-6 8h5l-2 7 8-10h-5l3-5z" fill={GOLD} />
    </>
  ),
  "🏆": (
    <>
      <path d="M9 7H4c0 6 2 9 6 9M23 7h5c0 6-2 9-6 9" fill="none" />
      <path d="M9 4h14v9a7 7 0 0 1-14 0zM14 20h4v5h-4zM9 25h14v4H9z" fill={GOLD} />
    </>
  ),
  "🥇": medal(GOLD, <path d="M14 17l3-2v10" fill="none" />),
  "🥈": medal("#D5DEEE", <path d="M13 17c1-3 7-2 5 2l-5 6h6" fill="none" />),
  "🥉": medal("#F0A465", <path d="M13 16h5l-3 3c5 0 5 7-2 5" fill="none" />),
  "🏅": medal(GOLD, <path d="m16 14 2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z" fill={CREAM} />),
  "🎯": (
    <>
      <circle cx="16" cy="16" r="13" fill={PINK} />
      <circle cx="16" cy="16" r="8" fill="#fff" />
      <circle cx="16" cy="16" r="3" fill={PINK} />
    </>
  ),
  "🧭": (
    <>
      <circle cx="16" cy="16" r="13" fill={CREAM} />
      <path d="m23 9-4 10-10 4 4-10z" fill={PINK} />
      {dot(16, 16, 2)}
    </>
  ),
  "🪜": (
    <>
      <path d="M9 2 6 30M23 2l3 28" fill="none" stroke={BROWN} strokeWidth="4" />
      <path d="M9 8h14M8.500 15h15M7.500 22h17" stroke={GOLD} strokeWidth="3.500" />
    </>
  ),
  "☀️": (
    <>
      <path d="M16 1v5M16 26v5M1 16h5M26 16h5M5.500 5.500 9 9M23 23l3.500 3.500M26.500 5.500 23 9M9 23l-3.500 3.500" stroke={ORANGE} strokeWidth="3" />
      <circle cx="16" cy="16" r="8" fill={GOLD} />
      {dot(13, 15)}
      {dot(19, 15)}
      <path d="M13 19q3 3 6 0" fill="none" />
    </>
  ),
  "🌅": (
    <>
      <circle cx="16" cy="16" r="14" fill="#8FD9FF" />
      <path d="M8 20a8 8 0 0 1 16 0z" fill={GOLD} />
      <path d="M3 20h26c-2 6-7 10-13 10S5 26 3 20z" fill={BLUE} />
    </>
  ),
  "⛺": (
    <>
      <path d="M16 4 2 28h28z" fill={ORANGE} />
      <path d="M16 14 9 28h14z" fill={E} />
      <path d="M16 4V1" />
    </>
  ),
  "🏞️": (
    <>
      <path d="M2 27 12 9l7 12 4-6 7 12z" fill={GREEN} />
      <path d="m12 9-3 5.500 3-1 3 2z" fill="#fff" />
      <circle cx="25" cy="7" r="4" fill={GOLD} />
    </>
  ),
  "⛰️": (
    <>
      <path d="M2 28 16 4l14 24z" fill={TEAL} />
      <path d="m16 4-5 9 5-2 5 3z" fill="#fff" />
    </>
  ),
  "👑": (
    <>
      <path d="M4 10l6 6 6-11 6 11 6-6-3 16H7z" fill={GOLD} />
      <circle cx="16" cy="21" r="2.500" fill={PINK} />
    </>
  ),
  "📜": (
    <>
      <path d="M8 4h17v21H8z" fill={CREAM} />
      <path d="M12 10h9M12 15h9M12 20h6" />
      <path d="M4 4a3 3 0 0 1 6 0v3H4zM22 25h7v1a3 3 0 0 1-3 3H10a3 3 0 0 1-2-4" fill={GOLD} />
    </>
  ),
  "✝️": <path d="M13 3h6v8h8v6h-8v12h-6V17H5v-6h8z" fill={GOLD} />,
  "🕊️": (
    <>
      <path d="M3 15c6 0 7 2 9 3 0-8 5-13 13-14-2 5-2 9-1 12 0 8-6 12-12 11l-8 3 3-6c-2-2-3-5-4-9z" fill="#fff" />
      {dot(9, 17)}
    </>
  ),
  "🦁": (
    <>
      <path d="m16 2 4 3 5 0 1 5 4 4-2 5 1 5-5 2-3 4-5-1-5 1-3-4-5-2 1-5-2-5 4-4 1-5h5z" fill={ORANGE} />
      <circle cx="16" cy="17" r="8" fill={GOLD} />
      {dot(13, 15)}
      {dot(19, 15)}
      <path d="M14 19h4l-2 2zM16 21q-1 3-3 1M16 21q1 3 3 1" fill={E} />
    </>
  ),
  "🐑": (
    <>
      <path d="M9 7a5 5 0 0 1 7-2 5 5 0 0 1 7 2 5 5 0 0 1 4 8 5 5 0 0 1-3 9 6 6 0 0 1-8 2 6 6 0 0 1-8-2 5 5 0 0 1-3-9 5 5 0 0 1 4-8z" fill="#fff" />
      <ellipse cx="16" cy="18" rx="6" ry="7" fill="#F2C9A0" />
      {dot(13.500, 16)}
      {dot(18.500, 16)}
      <path d="M14 21q2 2 4 0" fill="none" />
    </>
  ),
  "🐟": (
    <>
      <path d="M22 16l8-8v16z" fill={ORANGE} />
      <path d="M2 16c5-10 17-10 22 0-5 10-17 10-22 0z" fill={TEAL} />
      {dot(8, 14, 2)}
      <path d="M13 10q4 6 0 12" fill="none" />
    </>
  ),
  "🧒": face(16, 16, 12, BROWN),
  "🧑": face(16, 16, 12, E),
  "🧔": face(16, 14, 11, "#6B4324", true),
  "👨‍👩‍👧": (
    <>
      {face(9, 12, 7.500, "#6B4324", true)}
      {face(23, 12, 7.500, BROWN)}
      {face(16, 22, 7, E)}
    </>
  ),
  "🏠": (
    <>
      <path d="M6 14v15h20V14" fill={CREAM} />
      <path d="M2 16 16 3l14 13z" fill={PINK} />
      <path d="M13 29v-9h6v9z" fill={BROWN} />
    </>
  ),
  "🎮": (
    <>
      <path d="M9 7h14c5 0 7 7 7 14 0 6-5 6-9 0H11c-4 6-9 6-9 0 0-7 2-14 7-14z" fill={PURPLE} />
      <path d="M8 14h7M11.500 10.500v7" stroke="#fff" />
      <circle cx="21" cy="12" r="2" fill={GOLD} />
      <circle cx="24.500" cy="16" r="2" fill={PINK} />
    </>
  ),
  "✅": (
    <>
      <circle cx="16" cy="16" r="13" fill={GREEN} />
      <path d="m9 16 5 5 9-10" fill="none" stroke="#fff" strokeWidth="4" />
    </>
  ),
  "🔒": (
    <>
      <path d="M9 14V9a7 7 0 0 1 14 0v5" fill="none" strokeWidth="3.500" />
      <rect x="5" y="14" width="22" height="16" rx="4" fill={GOLD} />
      <path d="M16 20v4" strokeWidth="3.500" />
    </>
  ),
  "✂️": (
    <>
      <path d="M10 10 27 27M10 22 27 5" fill="none" strokeWidth="3.500" />
      <circle cx="7" cy="7" r="4.500" fill={PINK} />
      <circle cx="7" cy="25" r="4.500" fill={PINK} />
    </>
  ),
  "⏭️": (
    <>
      <path d="M3 6l11 10L3 26zM14 6l11 10-11 10z" fill={BLUE} />
      <rect x="25" y="6" width="5" height="20" rx="2" fill={GOLD} />
    </>
  ),
  "🔁": (
    <>
      <circle cx="16" cy="16" r="14" fill={TEAL} />
      <path d="M9 15a7 7 0 0 1 12-4M23 17a7 7 0 0 1-12 4M21 6v5h-5M11 26v-5h5" fill="none" stroke="#fff" strokeWidth="3" />
    </>
  ),
  "✨": (
    <>
      <path d="M12 3c1 8 3 10 11 11-8 1-10 3-11 11-1-8-3-10-11-11 8-1 10-3 11-11z" fill={GOLD} />
      <path d="M24 18c.5 4 2 5.500 6 6-4 .5-5.500 2-6 6-.5-4-2-5.500-6-6 4-.5 5.500-2 6-6z" fill={PINK} />
    </>
  ),
  "🚶": (
    <>
      <circle cx="18" cy="6" r="4" fill={SKIN} />
      <path d="M16 11l-5 8 5 1-1 10h4l1-8 4 8h4l-5-11-1-8z" fill={BLUE} />
      <path d="M7 6v24" stroke={BROWN} strokeWidth="3" />
    </>
  ),
  "🎉": (
    <>
      <path d="M3 29 10 11l11 11z" fill={PURPLE} />
      <path d="M17 13q0-8 6-9M20 17q6-5 10-1" fill="none" stroke={ORANGE} strokeWidth="3" />
      <circle cx="13" cy="5" r="2.500" fill={GREEN} />
      <circle cx="28" cy="9" r="2.500" fill={PINK} />
      <circle cx="27" cy="25" r="2.500" fill={GOLD} />
    </>
  ),
  "🙌": (
    <>
      {star(GOLD)}
      {dot(13, 15)}
      {dot(19, 15)}
      <path d="M12 19q4 4 8 0" fill="none" />
    </>
  ),
  "😮": (
    <>
      <circle cx="16" cy="16" r="13" fill={GOLD} />
      {dot(11, 13, 2)}
      {dot(21, 13, 2)}
      <ellipse cx="16" cy="22" rx="3.500" ry="4" fill={E} />
    </>
  ),
  "⏰": (
    <>
      <path d="M3 9a6 6 0 0 1 8-6zM29 9a6 6 0 0 0-8-6z" fill={PINK} />
      <circle cx="16" cy="18" r="12" fill={CREAM} />
      <path d="M16 11v7l5 3" fill="none" strokeWidth="3" />
    </>
  ),
  "🙏": (
    <>
      <path d="M16 29C6 22 2 17 2 11a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-4 11-14 18z" fill={PINK} />
      <path d="M8 11a3 3 0 0 1 3-3" fill="none" stroke="#fff" />
    </>
  ),
  "💛": (
    <>
      <path d="M16 29C6 22 2 17 2 11a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 6-4 11-14 18z" fill={GOLD} />
      <path d="M8 11a3 3 0 0 1 3-3" fill="none" stroke="#fff" />
    </>
  ),
  "📖": book(CREAM),
  "📚": (
    <>
      <rect x="3" y="21" width="26" height="8" rx="2" fill={BLUE} />
      <rect x="6" y="13" width="22" height="8" rx="2" fill={PINK} />
      <rect x="4" y="5" width="23" height="8" rx="2" fill={GREEN} />
      <path d="M8 9h4M10 17h4M7 25h4" stroke="#fff" />
    </>
  ),
  "🧠": (
    <>
      <path d="M9 21a8 8 0 1 1 14 0c-2 2-2 3-2 4H11c0-1 0-2-2-4z" fill={GOLD} />
      <path d="M12 29h8M13 15l3 3 3-3M16 18v7" fill="none" />
    </>
  ),
  "👣": (
    <>
      <ellipse cx="10" cy="20" rx="5" ry="8" fill={BROWN} />
      <ellipse cx="22" cy="12" rx="5" ry="8" fill={BROWN} />
      <circle cx="9" cy="8" r="2.500" fill={BROWN} />
      <circle cx="23" cy="25" r="2.500" fill={BROWN} />
    </>
  ),
  "💯": (
    <>
      {star(PINK)}
      <path d="m11 16 4 4 7-7" fill="none" stroke="#fff" strokeWidth="3.500" />
    </>
  ),
  "🕯️": (
    <>
      <path d="M16 2c4 4 5 6 5 9a5 5 0 0 1-10 0c0-3 1-5 5-9z" fill={ORANGE} />
      <rect x="11" y="16" width="10" height="13" rx="2" fill={CREAM} />
      <path d="M6 29h20" strokeWidth="3.500" />
    </>
  ),
  "🍞": (
    <>
      <path d="M3 17c0-14 26-14 26 0l-2 2v8H5v-8z" fill="#F0B45A" />
      <path d="M11 11l3 4M18 10l3 4" fill="none" stroke={CREAM} strokeWidth="3" />
    </>
  ),
  "🗺️": (
    <>
      <path d="M3 7l8-3 10 3 8-3v21l-8 3-10-3-8 3z" fill={CREAM} />
      <path d="M11 4v21M21 7v21" />
      <path d="M6 20q5-9 10-4t9-5" fill="none" stroke={PINK} strokeDasharray="3 3" />
    </>
  ),
  "☁️": <path d="M8 25a7 7 0 0 1 0-14 9 9 0 0 1 17 2 6 6 0 0 1-1 12z" fill="#fff" />,
  "🗝️": (
    <>
      <path d="M14 14 28 28M22 22l4-4M26 26l4-4" fill="none" stroke={BROWN} strokeWidth="4" />
      <circle cx="10" cy="10" r="7" fill={GOLD} />
      <circle cx="10" cy="10" r="2.500" fill={CREAM} />
    </>
  ),
  "🤝": (
    <>
      <circle cx="11" cy="16" r="9" fill={BLUE} />
      <circle cx="21" cy="16" r="9" fill={PINK} fillOpacity=".85" />
      <path d="m12 16 3 3 6-6" fill="none" stroke="#fff" strokeWidth="3" />
    </>
  ),
  "🪶": (
    <>
      <path d="M28 3C16 4 9 11 7 22l3 3c11-2 17-9 18-22z" fill="#fff" />
      <path d="M4 29l7-8 8-8" fill="none" />
    </>
  ),
  "⚔️": (
    <>
      <path d="M4 4h5l15 15-5 5L4 9z" fill="#D5DEEE" />
      <path d="M28 4h-5L8 19l5 5 15-15z" fill="#D5DEEE" />
      <path d="M5 23l4 4M27 23l-4 4" stroke={GOLD} strokeWidth="5" />
    </>
  ),
};

export function Art({ e, className = "h-8 w-8" }: { e: string; className?: string }) {
  const art = ART[e];
  if (!art) return <span aria-hidden>{e}</span>;
  return (
    <svg aria-hidden data-art={e} viewBox="0 0 32 32" stroke={E} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`inline-block shrink-0 ${className}`}>
      {art}
    </svg>
  );
}

/** One to three stars: gold when earned, faded when not. */
export function StarRow({ n, className = "h-5 w-5" }: { n: number; className?: string }) {
  return (
    <span role="img" aria-label={`${n} of 3 stars`} className="inline-flex gap-0.5 align-middle">
      {[1, 2, 3].map((i) => (
        <Art key={i} e="⭐" className={`${className} ${i <= n ? "" : "opacity-30 grayscale"}`} />
      ))}
    </span>
  );
}
