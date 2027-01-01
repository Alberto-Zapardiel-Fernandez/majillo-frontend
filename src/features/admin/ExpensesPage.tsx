import { useEffect, useMemo, useState } from 'react'
import { createOperatingExpense, deleteOperatingExpense, listOperatingExpenses } from '../../lib/api/expenses'
import type { OperatingExpense } from '../../lib/api/expenses'
import { showFeedback } from '../../components/feedback/FeedbackModal'

export function ExpensesPage() {
  const [expenses, setExpenses] = useState<OperatingExpense[]>([])
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [category, setCategory] = useState('General')
  const [description, setDescription] = useState('')
  const [supplier, setSupplier] = useState('')
  const [netAmount, setNetAmount] = useState('')
  const [taxRate, setTaxRate] = useState('21')
  const [deductible, setDeductible] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    try {
      setExpenses(await listOperatingExpenses())
    } catch {
      setError('No se han podido cargar los gastos operativos.')
    }
  }

  useEffect(() => { void load() }, [])

  const total = useMemo(() => expenses.reduce((sum, expense) => sum + expense.total, 0), [expenses])
  const tax = useMemo(() => expenses.filter((expense) => expense.deductible).reduce((sum, expense) => sum + expense.taxAmount, 0), [expenses])

  async function save() {
    const net = Number(netAmount.replace(',', '.'))
    const rate = Number(taxRate.replace(',', '.'))
    if (!date || !description.trim() || !Number.isFinite(net) || net < 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      setError('Completa una fecha, descripción e importes válidos.')
      return
    }
    try {
      await createOperatingExpense({
        expenseDate: date,
        category: category.trim() || 'General',
        description: description.trim(),
        supplierName: supplier.trim() || undefined,
        netAmount: net,
        taxRate: rate,
        deductible,
      })
      setDescription('')
      setSupplier('')
      setNetAmount('')
      await load()
      showFeedback('success', 'Gasto registrado correctamente.')
    } catch {
      setError('No se ha podido registrar el gasto.')
    }
  }

  async function remove(expense: OperatingExpense) {
    try {
      await deleteOperatingExpense(expense.id)
      await load()
      showFeedback('success', 'Gasto eliminado.')
    } catch {
      setError('No se ha podido eliminar el gasto.')
    }
  }

  return (
    <section className="page-section fiscal-page">
      <span className="eyebrow">Fiscalidad</span>
      <h1>Gastos operativos</h1>
      <p className="muted">Registra gastos del negocio para mejorar la estimación de IVA y resultado. Conserva siempre la factura original.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Nuevo gasto</span><h2>Registrar gasto</h2></div></div>
        <div className="form-grid">
          <label className="field"><span>Fecha</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <label className="field"><span>Categoría</span><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Software, transporte..." /></label>
          <label className="field form-field-wide"><span>Descripción</span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Concepto del gasto" /></label>
          <label className="field"><span>Proveedor</span><input value={supplier} onChange={(event) => setSupplier(event.target.value)} /></label>
          <label className="field"><span>Base sin IVA</span><input type="number" min="0" step="0.01" value={netAmount} onChange={(event) => setNetAmount(event.target.value)} /></label>
          <label className="field"><span>IVA (%)</span><input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} /></label>
          <label className="inline-form form-field-wide"><input type="checkbox" checked={deductible} onChange={(event) => setDeductible(event.target.checked)} /> IVA deducible (confirmar con asesoría)</label>
          <button className="button form-field-wide" type="button" onClick={() => void save()}>Registrar gasto</button>
        </div>
      </section>
      <div className="stats-grid fiscal-stats">
        <article className="stat-card"><span>Gastos registrados</span><strong>{expenses.length}</strong></article>
        <article className="stat-card"><span>Total con IVA</span><strong>{total.toFixed(2)} €</strong></article>
        <article className="stat-card"><span>IVA marcado deducible</span><strong>{tax.toFixed(2)} €</strong></article>
      </div>
      <section className="dashboard-panel fiscal-panel">
        <div className="panel-heading"><div><span className="eyebrow">Registro</span><h2>Histórico de gastos</h2></div></div>
        {expenses.length ? <div className="fiscal-table-wrap"><table className="fiscal-table"><thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>IVA</th><th className="numeric">Total</th><th /></tr></thead><tbody>{expenses.map((expense) => <tr key={expense.id}><td>{new Date(`${expense.expenseDate}T00:00:00`).toLocaleDateString('es-ES')}</td><td>{expense.category}</td><td>{expense.description}<small>{expense.supplierName || 'Sin proveedor'}</small></td><td>{expense.taxRate.toFixed(2)} % · {expense.deductible ? 'Deducible' : 'No deducible'}</td><td className="numeric">{expense.total.toFixed(2)} €</td><td className="numeric"><button className="button secondary" type="button" onClick={() => void remove(expense)}>Eliminar</button></td></tr>)}</tbody></table></div> : <p className="empty-state">Todavía no hay gastos registrados.</p>}
      </section>
    </section>
  )
}
