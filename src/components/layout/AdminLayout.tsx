import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { logout, validateSession } from '../../lib/api/auth'
import { ApiError, refreshAccessToken } from '../../lib/api/client'
import { getAccessToken, hasRole, isAccessTokenExpiringSoon } from '../../lib/auth/session'
import { showFeedback } from '../feedback/FeedbackModal'
import { ThemeToggle } from '../theme/ThemeToggle'
import { PublicFooter } from './PublicFooter'

export function AdminLayout() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<'checking' | 'authorized' | 'unauthorized'>('checking')

  useEffect(() => {
    let active = true

    async function verifySession() {
      try {
        await validateSession()
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
          if (active) setStatus('unauthorized')
          return
        }

        try {
          await refreshAccessToken()
          await validateSession()
        } catch {
          if (active) setStatus('unauthorized')
          return
        }
      }

      if (active) setStatus(hasRole('ADMIN') ? 'authorized' : 'unauthorized')
    }

    void verifySession()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const renewIfNeeded = () => {
      if (!isAccessTokenExpiringSoon(getAccessToken(), 120)) return
      void refreshAccessToken().catch(() => {
        showFeedback('error', 'No se ha podido renovar la sesión. Guarda tu trabajo y vuelve a iniciar sesión.')
      })
    }
    const interval = window.setInterval(renewIfNeeded, 60_000)
    window.addEventListener('focus', renewIfNeeded)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', renewIfNeeded)
    }
  }, [])

  async function handleLogout() {
    try {
      await logout()
    } finally {
      navigate('/admin/login', { replace: true })
    }
  }

  if (status === 'checking') {
    return <main className="auth-loading" aria-live="polite">Comprobando sesión...</main>
  }

  if (status === 'unauthorized') {
    return <Navigate to="/admin/login" replace />
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <Link className="brand" to="/admin">Majillo / admin</Link>
        <nav className="admin-nav" aria-label="Navegación de administración">
          <Link to="/admin">Resumen</Link>
          <Link to="/admin/products">Productos</Link>
          <Link to="/admin/catalog">Catálogo</Link>
          <Link to="/admin/master-data">Datos maestros</Link>
          <Link to="/admin/stock">Stock</Link>
          <Link to="/admin/suppliers">Proveedores</Link>
          <Link to="/admin/orders">Pedidos</Link>
          <Link to="/admin/purchases">Compras</Link>
          <ThemeToggle />
          <button className="button secondary" type="button" onClick={() => void handleLogout()}>Salir</button>
        </nav>
      </header>
      <main className="admin-main">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}
