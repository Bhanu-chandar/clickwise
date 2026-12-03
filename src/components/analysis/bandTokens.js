import { ShieldAlert, ShieldCheck, Siren, TriangleAlert } from 'lucide-react'

/** One source of truth for how each risk band looks, everywhere in the app. */
export const BAND_TOKENS = {
  low: {
    text: 'text-mint-400',
    ring: 'stroke-mint-400',
    chip: 'border-mint-400/25 bg-mint-500/[0.09] text-mint-300',
    glow: 'rgba(45,203,151,0.35)',
    icon: ShieldCheck,
  },
  medium: {
    text: 'text-caution-400',
    ring: 'stroke-caution-400',
    chip: 'border-caution-400/25 bg-caution-500/[0.09] text-caution-400',
    glow: 'rgba(245,165,36,0.35)',
    icon: TriangleAlert,
  },
  high: {
    text: 'text-danger-400',
    ring: 'stroke-danger-400',
    chip: 'border-danger-400/25 bg-danger-500/[0.09] text-danger-400',
    glow: 'rgba(242,85,90,0.38)',
    icon: ShieldAlert,
  },
  /** Beyond red: theft that completes in minutes if the user acts. */
  critical: {
    text: 'text-critical-400',
    ring: 'stroke-critical-400',
    chip: 'border-critical-400/35 bg-critical-500/[0.14] text-critical-400',
    glow: 'rgba(225,29,72,0.45)',
    icon: Siren,
  },
}

/** Weakest first. Anything comparing two bands uses this order. */
export const BAND_ORDER = ['low', 'medium', 'high', 'critical']
