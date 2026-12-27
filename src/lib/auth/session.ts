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

export function clearAccessToken() {
  window.localStorage.removeItem(accessTokenKey)
}

type JwtPayload = {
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
