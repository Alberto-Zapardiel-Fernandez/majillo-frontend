import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../lib/api/client'
import {
  createSupplier,
  listAllSuppliers,
  updateSupplier,
} from '../../lib/api/operations'
import type { Supplier } from '../../lib/api/operations'

type SupplierForm = {
  name: string
  taxIdentifier: string
  phone: string
  email: string
  website: string
  notes: string
  active: boolean
}

const emptyForm: SupplierForm = {
  name: '',
  taxIdentifier: '',
  phone: '',
  email: '',
  website: '',
  notes: '',
  active: true,
}

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [form, setForm] = useState<SupplierForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function load() {
    try {
      setSuppliers(await listAllSuppliers())
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? 'La sesión administrativa ha caducado. Vuelve a iniciar sesión.'
          : 'No hemos podido cargar los proveedores.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function setField<K extends keyof SupplierForm>(field: K, value: SupplierForm[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function editSupplier(supplier: Supplier) {
    setEditingId(supplier.id)
    setForm({
      name: supplier.name,
      taxIdentifier: supplier.taxIdentifier ?? '',
      phone: supplier.phone ?? '',
      email: supplier.email ?? '',
      website: supplier.website ?? '',
      notes: supplier.notes ?? '',
      active: supplier.active,
    })
    setSuccess(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const saved = editingId
        ? await updateSupplier(editingId, form)
        : await createSupplier(form)
      resetForm()
      setSuccess(`Proveedor "${saved.name}" ${editingId ? 'actualizado' : 'creado'} correctamente.`)
      await load()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError('Ya existe un proveedor con esos datos.')
      } else {
        setError('No hemos podido guardar el proveedor. Revisa los datos introducidos.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(supplier: Supplier) {
    const nextActive = !supplier.active
    const action = nextActive ? 'activar' : 'desactivar'
    if (!window.confirm(`¿Quieres ${action} el proveedor "${supplier.name}"?`)) return
    setError(null)
    setSuccess(null)
    try {
      await updateSupplier(supplier.id, {
        name: supplier.name,
        taxIdentifier: supplier.taxIdentifier,
        phone: supplier.phone,
        email: supplier.email,
        website: supplier.website,
        notes: supplier.notes,
        active: nextActive,
      })
      setSuccess(`Proveedor "${supplier.name}" ${nextActive ? 'activado' : 'desactivado'} correctamente.`)
      await load()
    } catch {
      setError(`No hemos podido ${action} el proveedor.`)
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Datos maestros</span>
      <h1>Proveedores</h1>
      <p className="muted">Gestiona los proveedores habituales que podrás asignar desde los productos y las compras.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}

      <details className="dashboard-panel supplier-editor" open={editingId !== null}>
        <summary className="panel-summary">{editingId ? 'Modificar proveedor' : 'Nuevo proveedor'}</summary>
        <div className="panel-heading">
          <div><span className="eyebrow">{editingId ? 'Edición' : 'Alta'}</span><h2>{editingId ? 'Modificar proveedor' : 'Añadir proveedor'}</h2></div>
          {editingId && <button className="button secondary" type="button" onClick={resetForm}>Cancelar edición</button>}
        </div>
        <form onSubmit={handleSubmit} className="form-grid supplier-form">
          <div className="field"><label htmlFor="supplier-name">Nombre *</label><input id="supplier-name" required value={form.name} onChange={(event) => setField('name', event.target.value)} /></div>
          <div className="field"><label htmlFor="supplier-tax">NIF / CIF</label><input id="supplier-tax" value={form.taxIdentifier} onChange={(event) => setField('taxIdentifier', event.target.value)} /></div>
          <div className="field"><label htmlFor="supplier-phone">Teléfono</label><input id="supplier-phone" value={form.phone} onChange={(event) => setField('phone', event.target.value)} /></div>
          <div className="field"><label htmlFor="supplier-email">Email</label><input id="supplier-email" type="email" value={form.email} onChange={(event) => setField('email', event.target.value)} /></div>
          <div className="field"><label htmlFor="supplier-website">Web</label><input id="supplier-website" type="text" placeholder="www.ejemplo.es" value={form.website} onChange={(event) => setField('website', event.target.value)} /></div>
          <div className="field supplier-notes"><label htmlFor="supplier-notes">Notas</label><textarea id="supplier-notes" rows={3} value={form.notes} onChange={(event) => setField('notes', event.target.value)} /></div>
          <div className="form-actions form-field-wide"><button className="button" type="submit" disabled={saving}>{saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear proveedor'}</button></div>
        </form>
      </details>

      <section className="dashboard-panel">
        <div className="panel-heading"><div><span className="eyebrow">Consulta</span><h2>Proveedores registrados</h2></div></div>
        {loading ? <p className="muted">Cargando proveedores...</p> : suppliers.length === 0 ? <p className="muted">Todavía no hay proveedores registrados.</p> : (
          <div className="activity-list">{suppliers.map((supplier) => (
            <div className="activity-row" key={supplier.id}>
              <div><strong>{supplier.name}</strong><span>{supplier.email ?? supplier.phone ?? 'Sin datos de contacto'}</span></div>
              <div className="product-card-actions">
                <span className={`status ${supplier.active ? 'status-confirmed' : 'status-cancelled'}`}>{supplier.active ? 'Activo' : 'Inactivo'}</span>
                <button className="button secondary" type="button" onClick={() => editSupplier(supplier)}>Editar</button>
                <button className="button secondary" type="button" onClick={() => void handleToggleActive(supplier)}>
                  {supplier.active ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            </div>
          ))}</div>
        )}
      </section>
    </section>
  )
}
