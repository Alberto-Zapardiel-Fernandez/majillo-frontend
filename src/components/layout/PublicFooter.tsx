import { Link } from 'react-router-dom'

const currentYear = new Date().getFullYear()

export function PublicFooter({ id }: { id?: string }) {
  return (
    <footer className="public-footer" id={id}>
      <div className="footer-main">
        <div>
          <Link className="brand" to="/">Majillo</Link>
          <p>Una marca que empieza con calma y crece con intención.</p>
        </div>
        <div className="footer-side">
          <nav className="footer-links" aria-label="Información legal">
            <Link to="/legal/aviso-legal">Aviso legal</Link>
            <Link to="/legal/privacidad">Privacidad</Link>
            <Link to="/legal/cookies">Cookies</Link>
            <Link to="/legal/condiciones">Condiciones</Link>
          </nav>
          <small>© {currentYear} Majillo. Todos los derechos reservados.</small>
          <button
            className="footer-cookie-link"
            type="button"
            onClick={() => window.dispatchEvent(new Event('majillo:cookie-settings'))}
          >
            Preferencias de cookies
          </button>
        </div>
      </div>
    </footer>
  )
}
