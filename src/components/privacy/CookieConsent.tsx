import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const consentKey = 'majillo.cookie-consent'

type Consent = {
  analytics: boolean
}

function readConsent(): Consent | null {
  const stored = window.localStorage.getItem(consentKey)
  if (!stored) return null

  try {
    const parsed = JSON.parse(stored) as Partial<Consent>
    return { analytics: parsed.analytics === true }
  } catch {
    window.localStorage.removeItem(consentKey)
    return null
  }
}

export function CookieConsent() {
  const [consent, setConsent] = useState<Consent | null>(() => readConsent())
  const [showSettings, setShowSettings] = useState(false)
  const [analytics, setAnalytics] = useState(false)

  useEffect(() => {
    if (consent?.analytics !== true) return
    // Analytics providers can be loaded here after explicit consent is granted.
  }, [consent])

  useEffect(() => {
    function openSettings() {
      setShowSettings(true)
    }

    window.addEventListener('majillo:cookie-settings', openSettings)
    return () => window.removeEventListener('majillo:cookie-settings', openSettings)
  }, [])

  function saveConsent(nextConsent: Consent) {
    window.localStorage.setItem(consentKey, JSON.stringify(nextConsent))
    setConsent(nextConsent)
    setShowSettings(false)
  }

  if (consent && !showSettings) return null

  return (
    <aside className={`cookie-consent${showSettings ? ' settings-open' : ''}`} aria-label="Preferencias de cookies">
      <div className="cookie-consent-content">
        <span className="eyebrow">Tu privacidad importa</span>
        <h2>Usamos cookies necesarias y preferencias</h2>
        <p>
          Las cookies técnicas permiten que la web funcione. Solo activaremos analítica
          si nos das permiso. Puedes cambiar tu elección cuando quieras.
        </p>
        <Link className="cookie-policy-link" to="/legal/cookies">Leer política de cookies</Link>
      </div>
      {showSettings ? (
        <div className="cookie-settings">
          <label>
            <input type="checkbox" checked disabled />
            <span>
              <strong>Necesarias</strong>
              <small>Imprescindibles para guardar la sesión y tus preferencias.</small>
            </span>
          </label>
          <label>
            <input type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} />
            <span>
              <strong>Analítica</strong>
              <small>Nos ayuda a entender el uso de la web. No está activa todavía.</small>
            </span>
          </label>
        </div>
      ) : null}
      <div className="cookie-actions">
        {showSettings ? (
          <button className="button secondary" type="button" onClick={() => saveConsent({ analytics })}>
            Guardar selección
          </button>
        ) : (
          <button className="button secondary" type="button" onClick={() => setShowSettings(true)}>
            Configurar
          </button>
        )}
        <button className="button secondary" type="button" onClick={() => saveConsent({ analytics: false })}>
          Solo necesarias
        </button>
        <button className="button" type="button" onClick={() => saveConsent({ analytics: true })}>
          Aceptar todas
        </button>
      </div>
    </aside>
  )
}
