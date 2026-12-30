import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { listProducts } from '../../lib/api/catalog'
import { ApiError } from '../../lib/api/client'
import {
  adjustStock,
  createWarehouse,
  getStock,
  listStockMovements,
  listVariants,
  listWarehouses,
  updateWarehouse,
} from '../../lib/api/operations'
import type { InventoryMovement, InventoryStock, ProductVariant, Warehouse } from '../../lib/api/operations'
import { showFeedback } from '../../components/feedback/FeedbackModal'

export function StockPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [variants, setVariants] = useState<ProductVariant[]>([])
  const [selectedWarehouse, setSelectedWarehouse] = useState('')
  const [selectedVariant, setSelectedVariant] = useState('')
  const [stock, setStock] = useState<InventoryStock | null>(null)
  const [movements, setMovements] = useState<InventoryMovement[]>([])
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [address, setAddress] = useState('')
  const [editingWarehouseId, setEditingWarehouseId] = useState<string | null>(null)
  const [delta, setDelta] = useState(1)
  const [reason, setReason] = useState('ADJUSTMENT')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function loadData() {
    try {
      const [nextWarehouses, nextProducts] = await Promise.all([listWarehouses(), listProducts()])
      const variantGroups = await Promise.all(nextProducts.map((product) => listVariants(product.id)))
      setWarehouses(nextWarehouses)
      setVariants(variantGroups.flat())
      setSelectedWarehouse((current) => current || nextWarehouses[0]?.id || '')
      setSelectedVariant((current) => current || variantGroups.flat()[0]?.id || '')
    } catch {
      setError('No hemos podido cargar la información de stock.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  async function loadSelection(warehouseId = selectedWarehouse, variantId = selectedVariant) {
    if (!warehouseId || !variantId) return
    try {
      const [nextStock, nextMovements] = await Promise.all([
        getStock(warehouseId, variantId),
        listStockMovements(warehouseId, variantId),
      ])
      setStock(nextStock)
      setMovements(nextMovements)
    } catch {
      setError('No hemos podido cargar el stock seleccionado.')
    }
  }

  useEffect(() => {
    void loadSelection()
  }, [selectedWarehouse, selectedVariant])

  async function handleWarehouse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    try {
      const warehouse = editingWarehouseId
        ? await updateWarehouse(editingWarehouseId, { name, code, address })
        : await createWarehouse({ name, code, address })
      setName('')
      setCode('')
      setAddress('')
      setEditingWarehouseId(null)
      setSuccess(`Almacén "${warehouse.name}" ${editingWarehouseId ? 'actualizado' : 'creado'} correctamente.`)
      showFeedback('success', `Almacén "${warehouse.name}" ${editingWarehouseId ? 'editado' : 'creado'} correctamente.`)
      await loadData()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setError('Ya existe un almacén con ese código. Introduce un código diferente.')
      } else {
        setError('No hemos podido crear el almacén. Revisa los datos introducidos.')
      }
    }
  }

  async function handleAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await adjustStock({
        warehouseId: selectedWarehouse,
        variantId: selectedVariant,
        delta,
        reason,
      })
      await loadSelection()
      showFeedback('success', 'Movimiento de stock registrado correctamente.')
    } catch {
      setError('No hemos podido ajustar el stock. Comprueba que el resultado no sea negativo.')
      showFeedback('error', 'No hemos podido ajustar el stock. Comprueba que el resultado no sea negativo.')
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Inventario</span>
      <h1>Stock</h1>
      <p className="muted">Controla existencias, almacenes y movimientos auditables.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}
      {loading ? <p className="muted">Cargando inventario...</p> : (
        <div className="dashboard-grid">
          <section className="dashboard-panel">
            <div className="panel-heading"><div><span className="eyebrow">Consulta</span><h2>Existencias</h2></div></div>
            <div className="field">
              <label htmlFor="stock-warehouse">Almacén</label>
              <select id="stock-warehouse" value={selectedWarehouse} onChange={(event) => setSelectedWarehouse(event.target.value)}>
                <option value="">Selecciona un almacén</option>
                {warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name} ({warehouse.code})</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="stock-variant">Variante</label>
              <select id="stock-variant" value={selectedVariant} onChange={(event) => setSelectedVariant(event.target.value)}>
                <option value="">Selecciona una variante</option>
                {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.product?.name ?? 'Producto'} · {variant.sku}</option>)}
              </select>
            </div>
            <div className="stat-card">
              <span className="muted">Stock actual</span>
              <strong>{stock?.quantity ?? 0}</strong>
              <span className="muted">{stock?.variant?.sku ?? 'Sin variante seleccionada'}</span>
            </div>
            <form onSubmit={handleAdjustment}>
              <div className="field">
                <label htmlFor="stock-delta">Variación</label>
                <input id="stock-delta" type="number" required value={delta} onChange={(event) => setDelta(Number(event.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="stock-reason">Motivo</label>
                <input id="stock-reason" required value={reason} onChange={(event) => setReason(event.target.value)} />
              </div>
              <button className="button" type="submit" disabled={!selectedWarehouse || !selectedVariant}>Registrar movimiento</button>
            </form>
          </section>
          <section className="dashboard-panel">
            <div className="panel-heading"><div><span className="eyebrow">Trazabilidad</span><h2>Movimientos</h2></div></div>
            {movements.length ? <div className="activity-list">{movements.map((movement) => (
              <div className="activity-row" key={movement.id}>
                <div><strong>{movement.quantity > 0 ? '+' : ''}{movement.quantity}</strong><span>{movement.reason} {movement.reference ? `· ${movement.reference}` : ''}</span></div>
              </div>
            ))}</div> : <p className="muted">No hay movimientos para esta selección.</p>}
            <hr className="panel-divider" />
            <div className="panel-heading"><div><span className="eyebrow">Almacenes existentes</span><h2>{warehouses.length} almacén{warehouses.length === 1 ? '' : 'es'}</h2></div></div>
            {warehouses.length ? <div className="activity-list">{warehouses.map((warehouse) => (
              <div className="activity-row" key={warehouse.id}>
                <div><strong>{warehouse.name}</strong><span>{warehouse.code}{warehouse.address ? ` · ${warehouse.address}` : ' · Sin dirección'}</span></div>
                <div className="product-card-actions">
                  <span className={`status ${warehouse.active ? 'status-confirmed' : 'status-cancelled'}`}>{warehouse.active ? 'Activo' : 'Inactivo'}</span>
                  <button className="button secondary" type="button" onClick={() => { setEditingWarehouseId(warehouse.id); setName(warehouse.name); setCode(warehouse.code); setAddress(warehouse.address ?? '') }}>Editar</button>
                </div>
              </div>
            ))}</div> : <p className="muted">Todavía no hay almacenes creados.</p>}
            <hr className="panel-divider" />
            <div className="panel-heading"><div><span className="eyebrow">{editingWarehouseId ? 'Edición' : 'Configuración'}</span><h2>{editingWarehouseId ? 'Modificar almacén' : 'Nuevo almacén'}</h2></div>{editingWarehouseId && <button className="button secondary" type="button" onClick={() => { setEditingWarehouseId(null); setName(''); setCode(''); setAddress('') }}>Cancelar edición</button>}</div>
            <form onSubmit={handleWarehouse}>
              <div className="field"><label htmlFor="warehouse-name">Nombre</label><input id="warehouse-name" required value={name} onChange={(event) => setName(event.target.value)} /></div>
              <div className="field"><label htmlFor="warehouse-code">Código</label><input id="warehouse-code" required value={code} onChange={(event) => setCode(event.target.value)} /></div>
              <div className="field"><label htmlFor="warehouse-address">Dirección</label><input id="warehouse-address" value={address} onChange={(event) => setAddress(event.target.value)} /></div>
              <button className="button secondary" type="submit">{editingWarehouseId ? 'Guardar cambios' : 'Crear almacén'}</button>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}
