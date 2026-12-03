import { avatarHue, initialsFor } from '../../data/handles.js'

/** Initials avatar, coloured deterministically from the handle. */
export function Avatar({ handle, size = 40, className = '' }) {
  const hue = avatarHue(handle)
  return (
    <span
      className={`flex shrink-0 select-none items-center justify-center rounded-full border font-display font-bold ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        color: `hsl(${hue} 72% 78%)`,
        borderColor: `hsl(${hue} 60% 50% / 0.3)`,
        background: `linear-gradient(145deg, hsl(${hue} 55% 20% / 0.9), hsl(${(hue + 40) % 360} 50% 12% / 0.9))`,
      }}
      aria-hidden="true"
    >
      {initialsFor(handle)}
    </span>
  )
}
