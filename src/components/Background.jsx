/**
 * Fixed ambient backdrop: a wide mint aurora, a cold counter-light, a faint grid
 * and a film grain. Purely decorative and pointer-transparent.
 */
export function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--bg)]" aria-hidden="true">
      <div
        className="absolute -top-[26rem] left-1/2 h-[46rem] w-[78rem] -translate-x-1/2 rounded-full opacity-[0.5] blur-[120px]"
        style={{
          background:
            'radial-gradient(48% 50% at 50% 50%, rgba(45,203,151,0.26) 0%, rgba(27,168,123,0.11) 45%, transparent 72%)',
        }}
      />
      <div
        className="absolute -bottom-[22rem] -left-[14rem] h-[40rem] w-[40rem] rounded-full opacity-40 blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(86,132,255,0.16) 0%, transparent 70%)' }}
      />
      <div
        className="absolute -right-[16rem] top-1/3 h-[34rem] w-[34rem] rounded-full opacity-30 blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(143,243,208,0.14) 0%, transparent 70%)' }}
      />
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(120% 80% at 50% 0%, black 10%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(120% 80% at 50% 0%, black 10%, transparent 72%)',
        }}
      />
      <div className="grain absolute inset-0" />
    </div>
  )
}
