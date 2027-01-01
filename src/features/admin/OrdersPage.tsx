import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { listProducts } from '../../lib/api/catalog'
import {
  addOrderItem,
  cancelOrder,
  confirmOrder,
  createOrder,
  deleteOrder,
  deleteOrderItem,
  dispatchOrder,
  getStock,
  listOrderItems,
  listClients,
  listOrders,
  listVariants,
  listWarehouses,
} from '../../lib/api/operations'
import type { Client, Order, OrderItem, ProductVariant, Warehouse } from '../../lib/api/operations'
import { showFeedback } from '../../components/feedback/FeedbackModal'

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [variants, setVariants] = useState<ProductVariant[]>([])
  const [variantStock, setVariantStock] = useState<Record<string, number>>({})
  const [productId, setProductId] = useState('')
  const [selectedOrder, setSelectedOrder] = useState('')
  const [clientId, setClientId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [variantId, setVariantId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [unitPrice, setUnitPrice] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [savingLine, setSavingLine] = useState(false)
  const [selectedOrderItems, setSelectedOrderItems] = useState<OrderItem[]>([])
  const [pendingRemoval, setPendingRemoval] = useState<OrderItem | null>(null)
  const [pendingOrderRemoval, setPendingOrderRemoval] = useState<Order | null>(null)

  async function load() {
    try {
      const [nextOrders, nextClients, nextWarehouses, products] = await Promise.all([
        listOrders(),
        listClients(),
        listWarehouses(),
        listProducts(),
      ])
      const variantGroups = await Promise.all(products.map((product) => listVariants(product.id)))
      setOrders(nextOrders)
      setClients(nextClients)
      setWarehouses(nextWarehouses)
      setVariants(variantGroups.flat())
      setClientId((current) => current || nextClients[0]?.id || '')
      setWarehouseId((current) => current || nextWarehouses[0]?.id || '')
      setVariantId((current) => current || variantGroups.flat()[0]?.id || '')
      setProductId((current) => current || variantGroups.flat()[0]?.product?.id || '')
    } catch {
      setError('No hemos podido cargar los pedidos y sus referencias.')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    if (!warehouseId || !variants.length) return
    void Promise.all(variants.map(async (variant) => {
      try {
        const stock = await getStock(warehouseId, variant.id)
        return [variant.id, stock.quantity] as const
      } catch {
        return [variant.id, 0] as const
      }
    })).then((entries) => setVariantStock(Object.fromEntries(entries)))
  }, [warehouseId, variants])

  const productsWithVariants = variants
    .filter((variant) => variant.product?.id)
    .reduce<Array<{ id: string; name: string }>>((items, variant) => {
      const product = variant.product
      if (product && !items.some((item) => item.id === product.id)) items.push({ id: product.id, name: product.name })
      return items
    }, [])
  const availableVariants = variants.filter((variant) => variant.product?.id === productId && (variantStock[variant.id] ?? 0) > 0)

  useEffect(() => {
    if (!selectedOrder) {
      setSelectedOrderItems([])
      return
    }
    void listOrderItems(selectedOrder)
      .then(setSelectedOrderItems)
      .catch(() => setError('No hemos podido cargar las líneas del pedido seleccionado.'))
  }, [selectedOrder])

  useEffect(() => {
    if (!availableVariants.some((variant) => variant.id === variantId)) setVariantId(availableVariants[0]?.id ?? '')
  }, [productId, variantStock, variants])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const order = await createOrder({ clientId: clientId || undefined, warehouseId })
      setSelectedOrder(order.id)
      await load()
    } catch {
      setError('No hemos podido crear el pedido.')
    }
  }

  async function addLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedPrice = Number(unitPrice.replace(',', '.'))
    if (!unitPrice.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      showFeedback('error', 'Introduce un precio unitario válido.')
      return
    }

    try {
      setSavingLine(true)
      await addOrderItem(selectedOrder, { variantId, quantity, unitPrice: parsedPrice })
      await load()
      setSelectedOrderItems(await listOrderItems(selectedOrder))
      showFeedback('success', 'Línea añadida al pedido.')
    } catch {
      setError('No hemos podido añadir la línea al pedido.')
      showFeedback('error', 'No hemos podido añadir la línea al pedido.')
    } finally {
      setSavingLine(false)
    }

  }

  function handleUnitPriceChange(value: string) {
    const sanitized = value.replace(/[^\d,]/g, '')
    const commaIndex = sanitized.indexOf(',')
    if (commaIndex < 0) {
      setUnitPrice(sanitized)
      return
    }
    const whole = sanitized.slice(0, commaIndex)
    const decimals = sanitized.slice(commaIndex + 1).replace(/,/g, '').slice(0, 2)
    setUnitPrice(`${whole},${decimals}`)
  }

  async function changeStatus(action: 'confirm' | 'cancel' | 'dispatch') {
    try {
      if (action === 'confirm') await confirmOrder(selectedOrder)
      if (action === 'cancel') await cancelOrder(selectedOrder)
      if (action === 'dispatch') await dispatchOrder(selectedOrder)
      await load()
    } catch {
      setError('La transición del pedido no es válida o no hay stock suficiente.')
    }

  }

  const selected = orders.find((order) => order.id === selectedOrder)
  const selectedVariant = variants.find((variant) => variant.id === variantId)
  const previewPrice = Number(unitPrice.replace(',', '.'))
  const previewBase = Number.isFinite(previewPrice) ? previewPrice * quantity : 0
  const previewTax = previewBase * (selectedVariant?.taxRate ?? 21) / 100

  async function removeLine(item: OrderItem) {
    if (!selected || selected.status !== 'DRAFT') return
    setPendingRemoval(item)
  }

  async function confirmRemoveLine() {
    if (!selected || !pendingRemoval) return
    try {
      await deleteOrderItem(selected.id, pendingRemoval.id)
      setSelectedOrderItems(await listOrderItems(selected.id))
      await load()
      showFeedback('success', 'Línea eliminada del pedido.')
    } catch {
      showFeedback('error', 'No se ha podido eliminar la línea del pedido.')
    } finally {
      setPendingRemoval(null)
    }

  }

  async function confirmRemoveOrder() {
    if (!pendingOrderRemoval) return
    try {
      await deleteOrder(pendingOrderRemoval.id)
      if (selectedOrder === pendingOrderRemoval.id) {
        setSelectedOrder('')
        setSelectedOrderItems([])
      }
      await load()
      showFeedback('success', 'Pedido DRAFT eliminado.')
    } catch {
      showFeedback('error', 'No se ha podido eliminar el pedido. Solo se pueden eliminar pedidos DRAFT.')
    } finally {
      setPendingOrderRemoval(null)
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Ventas</span>
      <h1>Pedidos</h1>
      <p className="muted">Prepara pedidos, reserva stock y registra el despacho.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="catalog-layout">
        <section className="dashboard-panel">
          <div className="panel-heading"><div><span className="eyebrow">Nuevo pedido</span><h2>Crear documento</h2></div></div>
          <form onSubmit={create}>
            <div className="field"><label htmlFor="order-client">Cliente (opcional)</label><select id="order-client" value={clientId} onChange={(event) => setClientId(event.target.value)}><option value="">Sin cliente</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></div>
            <div className="field"><label htmlFor="order-warehouse">Almacén</label><select id="order-warehouse" required value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}><option value="">Selecciona almacén</option>{warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select></div>
            <button className="button" type="submit" disabled={!warehouseId}>Crear pedido</button>
          </form>
          {selected && <form onSubmit={addLine}>
            <hr className="panel-divider" />
            <h2>Añadir línea</h2>
            <div className="field"><label htmlFor="order-product">Producto</label><select id="order-product" required value={productId} onChange={(event) => setProductId(event.target.value)}><option value="">Selecciona producto</option>{productsWithVariants.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></div>
            <div className="field"><label htmlFor="order-variant">Variante disponible</label><select id="order-variant" required value={variantId} onChange={(event) => setVariantId(event.target.value)}><option value="">Selecciona variante</option>{availableVariants.map((variant) => <option key={variant.id} value={variant.id}>{variant.sku} · {variantStock[variant.id]} ud. disponibles</option>)}</select></div>
            <div className="field"><label htmlFor="order-quantity">Cantidad</label><input id="order-quantity" type="number" min="1" required value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} /></div>
            <div className="field"><label htmlFor="order-price">Precio unitario sin IVA (€)</label><input id="order-price" type="text" inputMode="decimal" required pattern="\d+(,\d{1,2})?" placeholder="Ej. 24,90" value={unitPrice} onChange={(event) => handleUnitPriceChange(event.target.value)} /><small className="field-help">El sistema añadirá el IVA configurado para la variante.</small></div>
            <div className="order-tax-preview" aria-live="polite"><span>Base imponible: <strong>{previewBase.toFixed(2)} €</strong></span><span>IVA {selectedVariant?.taxRate ?? 21}%: <strong>{previewTax.toFixed(2)} €</strong></span><span>Total con IVA: <strong>{(previewBase + previewTax).toFixed(2)} €</strong></span></div>
            <button className="button secondary" type="submit" disabled={savingLine || !variantId}>{savingLine ? 'Añadiendo...' : 'Añadir línea'}</button>
          </form>}
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading"><div><span className="eyebrow">Histórico</span><h2>{orders.length} pedidos</h2></div></div>
          {orders.length ? <div className="activity-list">          {orders.map((order) => <div className="activity-row" key={order.id}><div><strong>{order.client?.name ?? 'Sin cliente'} · #{order.id.slice(0, 8)}</strong><span>{order.warehouse?.name} · {order.status}</span></div><div className="quick-actions"><button className="button secondary" type="button" onClick={() => setSelectedOrder(order.id)}>Gestionar</button>{order.status === 'DRAFT' && <><button className="button" type="button" onClick={() => { setSelectedOrder(order.id); void changeStatus('confirm') }}>Confirmar</button><button className="button danger-button" type="button" onClick={() => setPendingOrderRemoval(order)}>Eliminar</button></>}{order.status === 'CONFIRMED' && <button className="button" type="button" onClick={() => { setSelectedOrder(order.id); void changeStatus('dispatch') }}>Despachar</button>}{order.status === 'CONFIRMED' && <button className="button secondary" type="button" onClick={() => { setSelectedOrder(order.id); void changeStatus('cancel') }}>Cancelar</button>}</div></div>)}</div> : <p className="muted">Todavía no hay pedidos.</p>}
          {selected && <div className="order-detail-panel"><div className="panel-heading"><div><span className="eyebrow">Pedido seleccionado</span><h3>Detalle de líneas</h3></div><span className="status-pill">{selected.status}</span></div>{selectedOrderItems.length ? selectedOrderItems.map((item) => <div className="activity-row" key={item.id}><span><strong>{item.variant?.product?.name ?? 'Producto'}</strong><small>{item.variant?.sku ?? 'Sin SKU'} · {item.quantity} ud.</small></span><span className="quick-actions"><strong>{(item.unitPrice * item.quantity).toFixed(2)} €</strong>{selected.status === 'DRAFT' && <button className="icon-button danger" type="button" aria-label="Quitar línea del pedido" title="Quitar línea" onClick={() => void removeLine(item)}>×</button>}</span></div>) : <p className="muted">Todavía no hay líneas en este pedido.</p>}</div>}
        </section>
      </div>
      {pendingRemoval && <div className="feedback-backdrop" role="presentation"><section className="feedback-modal feedback-info" role="dialog" aria-modal="true" aria-labelledby="remove-line-title"><span className="eyebrow">Confirmar acción</span><h2 id="remove-line-title">¿Quieres quitar esta línea del pedido?</h2><p className="muted">{pendingRemoval.variant?.product?.name ?? 'Producto'} · {pendingRemoval.quantity} ud.</p><div className="quick-actions"><button className="button secondary" type="button" onClick={() => setPendingRemoval(null)}>Cancelar</button><button className="button" type="button" onClick={() => void confirmRemoveLine()}>Quitar línea</button></div></section></div>}
      {pendingOrderRemoval && <div className="feedback-backdrop" role="presentation"><section className="feedback-modal feedback-info" role="dialog" aria-modal="true" aria-labelledby="remove-order-title"><span className="eyebrow">Confirmar acción</span><h2 id="remove-order-title">¿Eliminar este pedido?</h2><p className="muted">Se eliminará el pedido DRAFT y sus líneas. Esta acción no se puede deshacer.</p><div className="quick-actions"><button className="button secondary" type="button" onClick={() => setPendingOrderRemoval(null)}>Cancelar</button><button className="button danger-button" type="button" onClick={() => void confirmRemoveOrder()}>Eliminar pedido</button></div></section></div>}
    </section>
  )
}
