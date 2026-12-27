import { Link, Outlet } from 'react-router-dom'
import { ThemeToggle } from '../theme/ThemeToggle'

export function PublicLayout() {
  return (
    <div className="site-shell">
      <header className="public-header">
        <Link className="brand" to="/">Majillo</Link>
        <nav className="public-nav" aria-label="Navegación principal">
          <a href="#propuesta">La propuesta</a>
          <a href="#contacto">Contacto</a>
          <ThemeToggle />
          <Link className="button" to="/admin/login">Iniciar sesión</Link>
        </nav>
      </header>
      <Outlet />
      <footer className="public-footer" id="contacto">
        <strong>Majillo</strong>
        <p>Una marca que empieza con calma y crece con intención.</p>
      </footer>
    </div>
  )
}
