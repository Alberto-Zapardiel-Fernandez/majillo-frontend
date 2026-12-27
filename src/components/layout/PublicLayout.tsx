import { Link, Outlet } from 'react-router-dom'

export function PublicLayout() {
  return (
    <div className="site-shell">
      <header className="public-header">
        <Link className="brand" to="/">majillo</Link>
        <nav className="public-nav" aria-label="Navegación principal">
          <a href="#propuesta">La propuesta</a>
          <a href="#contacto">Contacto</a>
          <Link className="button" to="/admin/login">Acceso privado</Link>
        </nav>
      </header>
      <Outlet />
      <footer className="public-footer" id="contacto">
        <strong>majillo</strong>
        <p>Una marca que empieza con calma y crece con intención.</p>
      </footer>
    </div>
  )
}
