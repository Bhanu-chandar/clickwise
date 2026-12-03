import { Briefcase, Fish, Gift, Headset, KeyRound, Landmark, QrCode, ShieldAlert, TrendingUp, Users } from 'lucide-react'

/** Explicit map so the bundle only carries the icons the library actually uses. */
export const TOPIC_ICONS = { Fish, QrCode, KeyRound, Briefcase, Gift, Landmark, Headset, TrendingUp, Users }

export const iconFor = (name) => TOPIC_ICONS[name] ?? ShieldAlert
