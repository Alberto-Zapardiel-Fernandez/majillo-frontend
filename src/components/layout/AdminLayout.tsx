import { useEffect, useRef, useState } from 'react'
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
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)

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
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenGroup(null)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenGroup(null)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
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
        <nav ref={navRef} className="admin-nav" aria-label="Navegación de administración" onClick={(event) => {
          if ((event.target as HTMLElement).closest('a')) setOpenGroup(null)
        }}>
          <Link to="/admin">Resumen</Link>
          <div className={`admin-nav-group ${openGroup === 'catalog' ? 'is-open' : ''}`} onMouseEnter={() => setOpenGroup('catalog')} onMouseLeave={() => setOpenGroup(null)}>
            <button type="button" className="admin-nav-trigger" aria-expanded={openGroup === 'catalog'} onClick={() => setOpenGroup((current) => current === 'catalog' ? null : 'catalog')}>Catálogo</button>
            <div className="admin-nav-menu">
              <Link to="/admin/products">Productos</Link>
              <Link to="/admin/catalog">Vista general</Link>
              <Link to="/admin/stock">Stock</Link>
            </div>
          </div>
          <div className={`admin-nav-group ${openGroup === 'operations' ? 'is-open' : ''}`} onMouseEnter={() => setOpenGroup('operations')} onMouseLeave={() => setOpenGroup(null)}>
            <button type="button" className="admin-nav-trigger" aria-expanded={openGroup === 'operations'} onClick={() => setOpenGroup((current) => current === 'operations' ? null : 'operations')}>Operaciones</button>
            <div className="admin-nav-menu">
              <Link to="/admin/orders">Pedidos</Link>
              <Link to="/admin/purchases">Compras</Link>
              <Link to="/admin/returns">Devoluciones</Link>
            </div>
          </div>
          <div className={`admin-nav-group ${openGroup === 'billing' ? 'is-open' : ''}`} onMouseEnter={() => setOpenGroup('billing')} onMouseLeave={() => setOpenGroup(null)}>
            <button type="button" className="admin-nav-trigger" aria-expanded={openGroup === 'billing'} onClick={() => setOpenGroup((current) => current === 'billing' ? null : 'billing')}>Facturación</button>
            <div className="admin-nav-menu">
              <Link to="/admin/billing">Facturas emitidas</Link>
              <Link to="/admin/supplier-invoices">Facturas de proveedores</Link>
              <Link to="/admin/fiscal-settings">Configuración fiscal</Link>
              <Link to="/admin/expenses">Gastos operativos</Link>
              <Link to="/admin/accounting">Costes y cierres</Link>
            </div>
          </div>
          <div className={`admin-nav-group ${openGroup === 'master-data' ? 'is-open' : ''}`} onMouseEnter={() => setOpenGroup('master-data')} onMouseLeave={() => setOpenGroup(null)}>
            <button type="button" className="admin-nav-trigger" aria-expanded={openGroup === 'master-data'} onClick={() => setOpenGroup((current) => current === 'master-data' ? null : 'master-data')}>Datos maestros</button>
            <div className="admin-nav-menu">
              <Link to="/admin/suppliers">Proveedores</Link>
              <Link to="/admin/master-data">Configuración</Link>
            </div>
          </div>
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
