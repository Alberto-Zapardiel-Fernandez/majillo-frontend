const accessTokenKey = 'majillo.accessToken'

export function saveAccessToken(token: string) {
  window.localStorage.setItem(accessTokenKey, token)
}

export function getAccessToken() {
  return window.localStorage.getItem(accessTokenKey)
}

export function hasAccessToken() {
  return Boolean(getAccessToken())
}

export function isAccessTokenExpiringSoon(token: string | null, leewaySeconds = 30) {
  if (!token) return true

  try {
    const payload = token.split('.')[1]
    if (!payload) return true
    const decoded = window.atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const parsed = JSON.parse(decoded) as JwtPayload
    return typeof parsed.exp !== 'number' || parsed.exp <= Math.floor(Date.now() / 1000) + leewaySeconds
  } catch {
    return true
  }
}

export function clearAccessToken() {
  window.localStorage.removeItem(accessTokenKey)
}

type JwtPayload = {
  exp?: unknown
  roles?: unknown
}

export function getRoles(): string[] {
  const token = getAccessToken()
  if (!token) return []

  try {
    const payload = token.split('.')[1]
    if (!payload) return []
    const decoded = window.atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const parsed = JSON.parse(decoded) as JwtPayload
    return Array.isArray(parsed.roles)
      ? parsed.roles.filter((role): role is string => typeof role === 'string')
      : []
  } catch {
    return []
  }
}

export function hasRole(role: string) {
  return getRoles().includes(role)
}
