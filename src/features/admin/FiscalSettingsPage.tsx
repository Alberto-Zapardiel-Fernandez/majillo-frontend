import { useEffect, useState } from 'react'
import { createInvoiceSeries, createTaxRate, listInvoiceSeries, listTaxRates } from '../../lib/api/fiscal'
import type { InvoiceSeries, TaxRate } from '../../lib/api/fiscal'
import { showFeedback } from '../../components/feedback/FeedbackModal'

export function FiscalSettingsPage() {
  const [rates, setRates] = useState<TaxRate[]>([])
  const [series, setSeries] = useState<InvoiceSeries[]>([])
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [rate, setRate] = useState('')
  const [seriesCode, setSeriesCode] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadSettings() {
    try {
      setLoading(true)
      const [taxRates, invoiceSeries] = await Promise.all([listTaxRates(), listInvoiceSeries()])
      setRates(taxRates)
      setSeries(invoiceSeries)
    } catch {
      showFeedback('error', 'No se han podido cargar los tipos impositivos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadSettings() }, [])

  async function addRate() {
    if (!code.trim() || !name.trim() || !rate) return
    try {
      await createTaxRate({ code: code.trim().toUpperCase(), name: name.trim(), rate: Number(rate) })
      setCode('')
      setName('')
      setRate('')
      await loadSettings()
      showFeedback('success', 'Tipo impositivo creado.')
    } catch {
      showFeedback('error', 'No se ha podido crear el tipo impositivo.')
    }
  }

  async function addSeries() {
    if (!seriesCode.trim()) return
    try {
      await createInvoiceSeries({ code: seriesCode.trim().toUpperCase() })
      setSeriesCode('')
      showFeedback('success', 'Serie de facturación preparada.')
    } catch {
      showFeedback('error', 'No se ha podido crear la serie de facturación.')
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Facturación</span>
      <h1>Configuración fiscal</h1>
      <p className="muted">Administra los tipos impositivos y prepara las series fiscales sin modificar la base de datos.</p>
      <div className="fiscal-settings-grid">
        <section className="dashboard-panel fiscal-panel">
          <div className="panel-heading"><div><span className="eyebrow">Tipos impositivos</span><h2>IVA, IGIC y operaciones especiales</h2></div></div>
          {loading ? <p className="muted">Cargando tipos...</p> : <div className="fiscal-rate-list">{rates.map((item) => <div className="fiscal-rate-row" key={item.id}><span><strong>{item.name}</strong><small>{item.code} · {item.territoryCode ?? 'Configurado'}</small></span><strong>{item.rate.toFixed(2)} %</strong></div>)}</div>}
          <div className="fiscal-action-box"><h3>Añadir tipo</h3><div className="form-grid"><label className="field"><span>Código</span><input value={code} onChange={(event) => setCode(event.target.value)} placeholder="VAT_ES_21" /></label><label className="field"><span>Porcentaje</span><input type="number" min="0" max="100" step="0.01" value={rate} onChange={(event) => setRate(event.target.value)} placeholder="21" /></label><label className="field form-field-wide"><span>Nombre</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="IVA general 21 %" /></label><button className="button form-field-wide" type="button" onClick={() => void addRate()}>Guardar tipo impositivo</button></div></div>
        </section>
        <section className="dashboard-panel fiscal-panel">
          <div className="panel-heading"><div><span className="eyebrow">Numeración</span><h2>Series de facturación</h2></div></div>
          <p className="muted">Deja preparadas las series que utilizarás al emitir facturas y rectificativas.</p>
          <div className="fiscal-rate-list">{series.map((item) => <div className="fiscal-rate-row" key={item.id}><span><strong>{item.code}</strong><small>{item.active ? 'Activa' : 'Inactiva'}</small></span><strong>{item.nextNumber}</strong></div>)}</div>
          <div className="fiscal-action-box"><h3>Nueva serie</h3><label className="field"><span>Código de serie</span><input value={seriesCode} onChange={(event) => setSeriesCode(event.target.value)} placeholder="F2026" /></label><button className="button" type="button" onClick={() => void addSeries()}>Crear serie</button></div>
          <div className="fiscal-info-box"><strong>Preparación fiscal</strong><p>Los datos fiscales de la empresa y la numeración definitiva podrán actualizarse cuando Majillo se dé de alta como empresa.</p></div>
        </section>
      </div>
    </section>
  )
}
