import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { DashboardPage } from './features/admin/DashboardPage'
import { LoginPage } from './features/auth/LoginPage'
import { HomePage } from './features/public/HomePage'
import { AboutPage } from './features/public/AboutPage'
import { LegalPage } from './features/public/LegalPage'
import { ProposalPage } from './features/public/ProposalPage'
import { CookieConsent } from './components/privacy/CookieConsent'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/propuesta" element={<ProposalPage />} />
          <Route path="/conocenos" element={<AboutPage />} />
          <Route path="/legal/:document" element={<LegalPage />} />
        </Route>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="catalog"
            element={<ComingSoon title="Catálogo" description="Aquí gestionaremos productos y variantes." />}
          />
          <Route
            path="stock"
            element={<ComingSoon title="Stock" description="Aquí veremos existencias, entradas y movimientos." />}
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <CookieConsent />
    </BrowserRouter>
  )
}

function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <section className="page-section">
      <span className="eyebrow">Próximamente</span>
      <h1>{title}</h1>
      <p className="muted">{description}</p>
    </section>
  )
}

export default App
