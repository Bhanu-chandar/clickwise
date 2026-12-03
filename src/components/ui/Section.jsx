export function Section({ id, children, className = '', tight = false }) {
  return (
    <section id={id} className={`relative ${tight ? 'py-14 sm:py-16' : 'py-20 sm:py-28'} ${className}`}>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  )
}

export function Eyebrow({ children, icon: Icon }) {
  return (
    <p className="eyebrow">
      {Icon ? <Icon size={13} className="text-mint-400" strokeWidth={2.4} /> : <span className="h-1 w-1 rounded-full bg-mint-400" />}
      {children}
    </p>
  )
}

export function Heading({ children, as: Tag = 'h2', className = '' }) {
  return (
    <Tag className={`mt-4 text-[1.85rem] font-bold leading-[1.12] sm:text-[2.6rem] ${className}`}>
      {children}
    </Tag>
  )
}

export function Lede({ children, className = '' }) {
  return <p className={`mt-4 max-w-2xl text-[15px] leading-relaxed dim sm:text-base ${className}`}>{children}</p>
}
