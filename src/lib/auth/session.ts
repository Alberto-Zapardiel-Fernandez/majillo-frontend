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
