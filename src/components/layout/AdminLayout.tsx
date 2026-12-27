import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { clearAccessToken, hasAccessToken } from '../../lib/auth/session'
import { ThemeToggle } from '../theme/ThemeToggle'
import { PublicFooter } from './PublicFooter'

export function AdminLayout() {
  const navigate = useNavigate()

  if (!hasAccessToken()) {
    return <Navigate to="/admin/login" replace />
  }

  function logout() {
    clearAccessToken()
    navigate('/admin/login')
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <Link className="brand" to="/admin">Majillo / admin</Link>
        <nav className="admin-nav" aria-label="Navegación de administración">
          <Link to="/admin">Resumen</Link>
          <Link to="/admin/catalog">Catálogo</Link>
          <Link to="/admin/stock">Stock</Link>
          <ThemeToggle />
          <button className="button secondary" type="button" onClick={logout}>Salir</button>
        </nav>
      </header>
      <main className="admin-main">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}
