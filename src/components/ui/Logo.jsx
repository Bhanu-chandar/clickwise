/** The ClickWise mark: a shield built from a cursor/click arrow and a verified tick. */
export function Logo({ size = 34, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cw-mark" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D8FBEE" />
          <stop offset="0.55" stopColor="#5FE3B6" />
          <stop offset="1" stopColor="#1BA87B" />
        </linearGradient>
      </defs>
      <path
        d="M20 4.5l12.5 5.2v9.1c0 8.6-5 14.8-12.5 19.2C12.5 33.6 7.5 27.4 7.5 18.8V9.7L20 4.5z"
        stroke="url(#cw-mark)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M14.8 19.6l4.3 4.3 7.3-8.4"
        stroke="url(#cw-mark)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Wordmark({ compact = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={compact ? 26 : 30} />
      <span className="font-display text-[1.05rem] font-bold tracking-[-0.03em] ink-strong">
        Click<span className="text-mint-400">Wise</span>
      </span>
    </span>
  )
}
