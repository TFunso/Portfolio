/**
 * The game icon set (32px grid): filled colours with a dark outline, so they read the same on any
 * tile, theme or device. Emoji render differently per platform, so navigation and cards use these.
 */
const E = "#2A1C5E";
const PATHS = {
  play: (
    <>
      <path d="M9 7h14c5 0 7 7 7 14 0 3-2 5-4.5 4.500L21 21H11l-4.500 4.500C4 26 2 24 2 21c0-7 2-14 7-14z" fill="#8B5CF6" />
      <path d="M8 14h7M11.500 10.500v7" stroke="#fff" />
      <circle cx="21" cy="12" r="2" fill="#FFD23F" />
      <circle cx="24.500" cy="16" r="2" fill="#FF5F7E" />
    </>
  ),
  compass: (
    <>
      <circle cx="16" cy="16" r="13" fill="#FFF7E2" />
      <path d="m22 10-3 9-9 3 3-9z" fill="#FF5F7E" />
    </>
  ),
  create: (
    <>
      <path d="M28 3C16 4 9 11 7 22l3 3c11-2 17-9 18-22z" fill="#fff" />
      <path d="M4 29l7-8 8-8" fill="none" />
    </>
  ),
  book: (
    <>
      <path d="M3 6c5-3 10-2 13 1 3-3 8-4 13-1v20c-5-2-10-1-13 2-3-3-8-4-13-2z" fill="#FFF7E2" />
      <path d="M16 7v21M7 12h5M7 17h5M20 12h5M20 17h5" />
    </>
  ),
  trophy: (
    <>
      <path d="M9 7H4c0 6 2 9 6 9M23 7h5c0 6-2 9-6 9" fill="none" />
      <path d="M9 4h14v9a7 7 0 0 1-14 0zM14 20h4v5h-4zM10 25h12v4H10z" fill="#FFD23F" />
    </>
  ),
  target: (
    <>
      <circle cx="16" cy="16" r="13" fill="#FF5F7E" />
      <circle cx="16" cy="16" r="8" fill="#fff" />
      <circle cx="16" cy="16" r="3" fill="#FF5F7E" />
    </>
  ),
  star: <path d="m16 3 4 8.500 9 1-6.700 6.300 1.900 9.200L16 23.500 7.800 28l1.900-9.200L3 12.500l9-1z" fill="#FFD23F" />,
  arrow: <path d="M6 16h19M17 8l8 8-8 8" fill="none" stroke="currentColor" strokeWidth="3.500" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-6 w-6" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" stroke={E} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {PATHS[name]}
    </svg>
  );
}
