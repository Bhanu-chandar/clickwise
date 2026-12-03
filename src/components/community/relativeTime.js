/** Twitter-style compact timestamps: 12s, 4m, 3h, 2d, then a date. */
export function relativeTime(millis, locale = 'en-IN') {
  if (!millis) return ''
  const diff = Date.now() - millis
  if (diff < 0) return 'now'
  const sec = Math.floor(diff / 1000)
  if (sec < 10) return 'now'
  if (sec < 60) return `${sec}s`
  const min = Math.floor(sec / 60)
  if (min < 60) return `${min}m`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h`
  const days = Math.floor(hr / 24)
  if (days < 7) return `${days}d`
  const date = new Date(millis)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function fullTime(millis, locale = 'en-IN') {
  if (!millis) return ''
  return new Date(millis).toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
