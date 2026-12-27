import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { listProducts } from '../../lib/api/catalog'
import {
  addPurchaseItem,
  createPurchase,
  listPurchases,
  listSupplierOffers,
  listSuppliers,
  listVariants,
  listWarehouses,
  orderPurchase,
  receivePurchase,
} from '../../lib/api/operations'
import type { Purchase, Supplier, SupplierOffer, Warehouse } from '../../lib/api/operations'

export function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [offers, setOffers] = useState<SupplierOffer[]>([])
  const [selectedPurchase, setSelectedPurchase] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [offerId, setOfferId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    try {
      const [nextPurchases, nextSuppliers, nextWarehouses, products] = await Promise.all([
        listPurchases(),
        listSuppliers(),
        listWarehouses(),
        listProducts(),
      ])
      const variantGroups = await Promise.all(products.map((product) => listVariants(product.id)))
      const offerGroups = await Promise.all(variantGroups.flat().map((variant) => listSupplierOffers(variant.id)))
      setPurchases(nextPurchases)
      setSuppliers(nextSuppliers)
      setWarehouses(nextWarehouses)
      setOffers(offerGroups.flat())
      setSupplierId((current) => current || nextSuppliers[0]?.id || '')
      setWarehouseId((current) => current || nextWarehouses[0]?.id || '')
    } catch {
      setError('No hemos podido cargar las compras y sus referencias.')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const purchase = await createPurchase({ supplierId, warehouseId })
      setSelectedPurchase(purchase.id)
      await load()
    } catch {
      setError('No hemos podido crear la compra.')
    }
  }

  async function addLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await addPurchaseItem(selectedPurchase, { offerId, quantity })
      await load()
    } catch {
      setError('No hemos podido añadir la línea de compra.')
    }
  }

  async function changeStatus(action: 'order' | 'receive') {
    try {
      if (action === 'order') await orderPurchase(selectedPurchase)
      else await receivePurchase(selectedPurchase)
      await load()
    } catch {
      setError('La transición de compra no es válida o ha fallado.')
    }
  }

  const selected = purchases.find((purchase) => purchase.id === selectedPurchase)

  return (
    <section className="page-section">
      <span className="eyebrow">Abastecimiento</span>
      <h1>Compras</h1>
      <p className="muted">Crea compras, añade ofertas de proveedor y registra recepciones.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="catalog-layout">
        <section className="dashboard-panel">
          <div className="panel-heading"><div><span className="eyebrow">Nueva compra</span><h2>Crear documento</h2></div></div>
          <form onSubmit={create}>
            <div className="field"><label htmlFor="purchase-supplier">Proveedor</label><select id="purchase-supplier" required value={supplierId} onChange={(event) => setSupplierId(event.target.value)}><option value="">Selecciona proveedor</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></div>
            <div className="field"><label htmlFor="purchase-warehouse">Almacén</label><select id="purchase-warehouse" required value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}><option value="">Selecciona almacén</option>{warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select></div>
            <button className="button" type="submit" disabled={!supplierId || !warehouseId}>Crear compra</button>
          </form>
          {selected && <form onSubmit={addLine}>
            <hr className="panel-divider" />
            <h2>Añadir línea</h2>
            <div className="field"><label htmlFor="purchase-offer">Oferta</label><select id="purchase-offer" required value={offerId} onChange={(event) => setOfferId(event.target.value)}><option value="">Selecciona oferta</option>{offers.filter((offer) => !offer.supplier || offer.supplier.id === selected.supplier.id).map((offer) => <option key={offer.id} value={offer.id}>{offer.variant?.sku ?? offer.supplierSku} · {offer.unitCost} {offer.currency ?? 'EUR'}</option>)}</select></div>
            <div className="field"><label htmlFor="purchase-quantity">Cantidad</label><input id="purchase-quantity" type="number" min="1" required value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} /></div>
            <button className="button secondary" type="submit" disabled={!offerId}>Añadir línea</button>
          </form>}
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading"><div><span className="eyebrow">Histórico</span><h2>{purchases.length} compras</h2></div></div>
          {purchases.length ? <div className="activity-list">{purchases.map((purchase) => <div className="activity-row" key={purchase.id}><div><strong>{purchase.supplier?.name ?? 'Proveedor'} · #{purchase.id.slice(0, 8)}</strong><span>{purchase.warehouse?.name} · {purchase.status}</span></div><div className="quick-actions"><button className="button secondary" type="button" onClick={() => setSelectedPurchase(purchase.id)}>Gestionar</button>{purchase.status === 'DRAFT' && <button className="button" type="button" onClick={() => { setSelectedPurchase(purchase.id); void changeStatus('order') }}>Pedir</button>}{purchase.status === 'ORDERED' && <button className="button" type="button" onClick={() => { setSelectedPurchase(purchase.id); void changeStatus('receive') }}>Recibir</button>}</div></div>)}</div> : <p className="muted">Todavía no hay compras.</p>}
        </section>
      </div>
    </section>
  )
}
