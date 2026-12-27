import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { DashboardPage } from './features/admin/DashboardPage'
import { CatalogPage } from './features/admin/CatalogPage'
import { OrdersPage } from './features/admin/OrdersPage'
import { PurchasesPage } from './features/admin/PurchasesPage'
import { StockPage } from './features/admin/StockPage'
import { LoginPage } from './features/auth/LoginPage'
import { HomePage } from './features/public/HomePage'
import { AboutPage } from './features/public/AboutPage'
import { LegalPage } from './features/public/LegalPage'
import { CookieConsent } from './components/privacy/CookieConsent'
import { GoogleOAuthProvider } from '@react-oauth/google'
import './App.css'

function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const routes = (
    <>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/conocenos" element={<AboutPage />} />
          <Route path="/legal/:document" element={<LegalPage />} />
        </Route>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="catalog"
            element={<CatalogPage />}
          />
          <Route path="stock" element={<StockPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="purchases" element={<PurchasesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <CookieConsent />
    </>
  )

  return (
    <BrowserRouter>
      {googleClientId ? (
        <GoogleOAuthProvider clientId={googleClientId}>{routes}</GoogleOAuthProvider>
      ) : routes}
    </BrowserRouter>
  )
}

export default App
