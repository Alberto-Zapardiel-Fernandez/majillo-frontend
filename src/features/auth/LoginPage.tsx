import { useState } from 'react'
import type { FormEvent } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { Link, useNavigate } from 'react-router-dom'
import { login, loginWithGoogle } from '../../lib/api/auth'
import { ThemeToggle } from '../../components/theme/ThemeToggle'
import { PublicFooter } from '../../components/layout/PublicFooter'

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await login(email, password)
      navigate('/admin', { replace: true })
    } catch {
      setError('No hemos podido iniciar sesión. Revisa tus datos e inténtalo de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-header">
            <Link className="auth-back" to="/" aria-label="Volver a la página principal">
              <span aria-hidden="true">←</span>
              <span className="auth-back-label">Volver</span>
            </Link>
            <Link className="brand" to="/">Majillo</Link>
            <ThemeToggle />
          </div>
          <h1>Iniciar sesión</h1>
          <p className="muted">Accede a tu cuenta desde cualquier dispositivo.</p>
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="password">Contraseña</label>
              <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button" type="submit" disabled={submitting}>
              {submitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
          {import.meta.env.VITE_GOOGLE_CLIENT_ID ? (
            <div className="google-login">
              <span className="auth-divider">o continúa con Google</span>
              <GoogleLogin
                onSuccess={async (response) => {
                  if (!response.credential) {
                    setError('Google no ha devuelto una credencial válida.')
                    return
                  }
                  setError(null)
                  setSubmitting(true)
                  try {
                    await loginWithGoogle(response.credential)
                    navigate('/admin', { replace: true })
                  } catch {
                    setError('No hemos podido validar tu cuenta de Google.')
                  } finally {
                    setSubmitting(false)
                  }
                }}
                onError={() => setError('No hemos podido iniciar sesión con Google.')}
              />
            </div>
          ) : null}
        </section>
      </main>
      <PublicFooter />
    </div>
  )
}
