import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { DashboardPage } from './features/admin/DashboardPage'
import { CatalogOverviewPage } from './features/admin/CatalogOverviewPage'
import { ProductsPage } from './features/admin/ProductsPage'
import { OrdersPage } from './features/admin/OrdersPage'
import { PurchasesPage } from './features/admin/PurchasesPage'
import { StockPage } from './features/admin/StockPage'
import { SuppliersPage } from './features/admin/SuppliersPage'
import { MasterDataPage } from './features/admin/MasterDataPage'
import { LoginPage } from './features/auth/LoginPage'
import { HomePage } from './features/public/HomePage'
import { AboutPage } from './features/public/AboutPage'
import { LegalPage } from './features/public/LegalPage'
import { CookieConsent } from './components/privacy/CookieConsent'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { FeedbackModal } from './components/feedback/FeedbackModal'
import { BillingPage } from './features/admin/BillingPage'
import { SupplierInvoicesPage } from './features/admin/SupplierInvoicesPage'
import { ReturnsPage } from './features/admin/ReturnsPage'
import { FiscalSettingsPage } from './features/admin/FiscalSettingsPage'
import { ExpensesPage } from './features/admin/ExpensesPage'
import { AccountingPage } from './features/admin/AccountingPage'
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
          <Route path="products" element={<ProductsPage />} />
          <Route path="catalog" element={<CatalogOverviewPage />} />
          <Route path="master-data" element={<MasterDataPage />} />
          <Route path="stock" element={<StockPage />} />
          <Route path="suppliers" element={<SuppliersPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="purchases" element={<PurchasesPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="supplier-invoices" element={<SupplierInvoicesPage />} />
          <Route path="returns" element={<ReturnsPage />} />
          <Route path="fiscal-settings" element={<FiscalSettingsPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="accounting" element={<AccountingPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <CookieConsent />
      <FeedbackModal />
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
