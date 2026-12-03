const base =
  'group relative inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-45'

const sizes = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-[52px] px-7 text-[15px]',
}

const variants = {
  primary:
    'bg-[#EDEFF5] text-ink-950 shadow-[0_10px_36px_-12px_rgba(237,239,245,0.45)] hover:bg-white hover:shadow-[0_14px_44px_-12px_rgba(237,239,245,0.6)] active:translate-y-px',
  mint:
    'bg-gradient-to-b from-mint-300 to-mint-500 text-[#04120C] shadow-[0_12px_40px_-14px_rgba(45,203,151,0.7)] hover:brightness-[1.07] active:translate-y-px',
  ghost:
    'border hairline layer-2 ink backdrop-blur hover:border-[var(--edge-strong)] hover:layer-3 active:translate-y-px',
  quiet: 'dim hover:ink hover:layer-3',
  danger:
    'border border-danger-400/30 bg-danger-500/10 text-danger-400 hover:bg-danger-500/16 hover:border-danger-400/50',
}

export function Button({
  as = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const Tag = as
  return (
    <Tag className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {children}
    </Tag>
  )
}
