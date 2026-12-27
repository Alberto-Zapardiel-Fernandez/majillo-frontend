import { Link, Outlet } from 'react-router-dom'
import { ThemeToggle } from '../theme/ThemeToggle'
import { PublicFooter } from './PublicFooter'

export function PublicLayout() {
  return (
    <div className="site-shell">
      <header className="public-header">
        <Link className="brand" to="/">Majillo</Link>
        <nav className="public-nav" aria-label="Navegación principal">
          <Link to="/#propuesta">La propuesta</Link>
          <Link to="/conocenos">Conócenos</Link>
          <Link to="/#contacto">Contacto</Link>
          <ThemeToggle />
          <Link className="button" to="/admin/login">Iniciar sesión</Link>
        </nav>
      </header>
      <Outlet />
      <PublicFooter id="contacto" />
    </div>
  )
}
