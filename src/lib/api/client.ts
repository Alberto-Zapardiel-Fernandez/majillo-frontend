import { getAccessToken, isAccessTokenExpiringSoon } from '../auth/session'

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1'
let refreshPromise: Promise<void> | null = null

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message = `API request failed with status ${status}`) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function publishApiError(error: ApiError) {
  window.dispatchEvent(new CustomEvent<{ status: number; message: string }>('majillo:api-error', {
    detail: { status: error.status, message: error.message },
  }))
}

export async function refreshAccessToken(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = import('./auth')
      .then(({ refreshSession }) => refreshSession())
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function createApiError(response: Response): Promise<ApiError> {
  let message = `La API ha respondido con el estado ${response.status}.`
  try {
    const payload = await response.json() as { message?: string; detail?: string; error?: string }
    message = payload.message ?? payload.detail ?? payload.error ?? message
  } catch {
    // Algunas respuestas de error no contienen JSON.
  }
  return new ApiError(response.status, message)
}

async function request<T>(path: string, init: RequestInit, retried = false): Promise<T> {
  let token = getAccessToken()
  if (!retried && !path.startsWith('/auth/') && isAccessTokenExpiringSoon(token)) {
    try {
      await refreshAccessToken()
      token = getAccessToken()
    } catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError(401, 'La sesión administrativa ha caducado. Inicia sesión de nuevo.')
    }
  }

  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
  })

  if (response.status === 401 && !retried && !path.startsWith('/auth/')) {
    try {
      await refreshAccessToken()
      return request<T>(path, init, true)
    } catch (refreshError) {
      if (refreshError instanceof ApiError) {
        publishApiError(refreshError)
        throw refreshError
      }
      const error = new ApiError(
        401,
        'La sesión administrativa ha caducado y no se ha podido renovar. Vuelve a iniciar sesión.',
      )
      publishApiError(error)
      throw error
    }
  }

  if (!response.ok) {
    let message = `La API ha respondido con el estado ${response.status}.`
    try {
      const payload = await response.json() as { message?: string; detail?: string }
      message = payload.message ?? payload.detail ?? message
    } catch {
      // Algunas respuestas de error no contienen JSON.
    }
    const error = new ApiError(response.status, message)
    publishApiError(error)
    throw error
  }
  if (response.status === 204) return undefined as T

  return response.json() as Promise<T>
}

export function get<T>(path: string): Promise<T> {
  return request<T>(path, { method: 'GET' })
}

export function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function put<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function patch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export function del<T = void>(path: string): Promise<T> {
  return request<T>(path, { method: 'DELETE' })
}

export async function uploadFile<T>(
  path: string,
  file: File,
  fields: Record<string, string> = {},
  retried = false,
): Promise<T> {
  const formData = new FormData()
  formData.append('file', file)
  Object.entries(fields).forEach(([key, value]) => formData.append(key, value))

  let token = getAccessToken()
  if (!retried && isAccessTokenExpiringSoon(token)) {
    await refreshAccessToken()
    token = getAccessToken()
  }
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'POST',
    body: formData,
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

  if (response.status === 401 && !retried) {
    await refreshAccessToken()
    return uploadFile(path, file, fields, true)
  }
  if (!response.ok) {
    const error = new ApiError(response.status)
    publishApiError(error)
    throw error
  }
  return response.json() as Promise<T>
}

export async function downloadFile(
  path: string,
  filename: string,
  retried = false,
): Promise<void> {
  let token = getAccessToken()
  if (!retried && isAccessTokenExpiringSoon(token)) {
    await refreshAccessToken()
    token = getAccessToken()
  }
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'GET',
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (response.status === 401 && !retried) {
    await refreshAccessToken()
    return downloadFile(path, filename, true)
  }
  if (!response.ok) {
    const error = await createApiError(response)
    publishApiError(error)
    throw error
  }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
