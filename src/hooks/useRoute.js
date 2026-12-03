import { useCallback, useEffect, useState } from 'react'

export const ROUTES = ['home', 'analyze', 'links', 'community', 'learn', 'quiz', 'about', 'login', 'register']

/** Routes shown in the primary nav; login and register are reachable but unlisted. */
export const PRIMARY_NAV = ['home', 'analyze', 'links', 'community', 'learn', 'quiz', 'about']

function parse() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, query] = raw.split('?')
  const route = ROUTES.includes(path) ? path : 'home'
  return { route, params: new URLSearchParams(query ?? '') }
}

/**
 * Minimal hash router. Keeps the app dependency-light while still giving every
 * section a real, shareable URL and working browser back/forward.
 */
export function useRoute() {
  const [state, setState] = useState(() =>
    typeof window === 'undefined' ? { route: 'home', params: new URLSearchParams() } : parse(),
  )

  useEffect(() => {
    const onHash = () => setState(parse())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = useCallback((route, params) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : ''
    const next = `#/${route}${qs}`
    if (window.location.hash === next) setState(parse())
    else window.location.hash = next
  }, [])

  return { ...state, navigate }
}
