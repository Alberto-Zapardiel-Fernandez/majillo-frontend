import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { listBrands, listCategories, listProductImages, listProducts } from '../../lib/api/catalog'
import type { ProductImage } from '../../lib/api/catalog'
import { useNavigate } from 'react-router-dom'
import {
  addPurchaseItem,
  createPurchase,
  archivePurchase,
  deletePurchaseItem,
  listPurchaseItems,
  listPurchases,
  listSupplierOffers,
  listSuppliers,
  listVariants,
  listWarehouses,
  orderPurchase,
  receivePurchase,
  unarchivePurchase,
} from '../../lib/api/operations'
import type { Purchase, PurchaseItem, Supplier, SupplierOffer, Warehouse } from '../../lib/api/operations'
import { showFeedback } from '../../components/feedback/FeedbackModal'

const statusLabels: Record<string, string> = {
  DRAFT: 'Borrador',
  ORDERED: 'Pedida',
  PARTIALLY_RECEIVED: 'Parcialmente recibida',
  RECEIVED: 'Recibida',
  CANCELLED: 'Cancelada',
}

export function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [variants, setVariants] = useState<Awaited<ReturnType<typeof listVariants>>>([])
  const [categories, setCategories] = useState<Awaited<ReturnType<typeof listCategories>>>([])
  const [brands, setBrands] = useState<Awaited<ReturnType<typeof listBrands>>>([])
  const [variantCategories, setVariantCategories] = useState<Record<string, string>>({})
  const [variantBrands, setVariantBrands] = useState<Record<string, string>>({})
  const [variantReferences, setVariantReferences] = useState<Record<string, string>>({})
  const [productImages, setProductImages] = useState<Record<string, ProductImage[]>>({})
  const [offers, setOffers] = useState<SupplierOffer[]>([])
  const [items, setItems] = useState<PurchaseItem[]>([])
  const [receiving, setReceiving] = useState(false)
  const [receiptQuantities, setReceiptQuantities] = useState<Record<string, number>>({})
  const [selectedPurchaseId, setSelectedPurchaseId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [variantId, setVariantId] = useState('')
  const [newArticle, setNewArticle] = useState(false)
  const [newArticleAction, setNewArticleAction] = useState<'internal' | 'create'>('internal')
  const [articleSearch, setArticleSearch] = useState('')
  const [nameFilter, setNameFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [description, setDescription] = useState('')
  const [supplierSku, setSupplierSku] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [newProductName, setNewProductName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [statusFilter, setStatusFilter] = useState<'ALL' | Purchase['status']>('ALL')
  const [showArchived, setShowArchived] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const selectedPurchase = purchases.find((purchase) => purchase.id === selectedPurchaseId)
  const filteredPurchases = useMemo(() => purchases.filter((purchase) => {
    const purchaseDate = purchase.orderedAt.slice(0, 10)
    const matchesStatus = statusFilter === 'ALL' || purchase.status === statusFilter
    const text = `${purchase.supplier?.name ?? ''} ${purchase.warehouse?.name ?? ''} ${purchase.id}`.toLowerCase()
    return matchesStatus && text.includes(query.trim().toLowerCase())
      && (showArchived || !purchase.archived)
      && (!dateFrom || purchaseDate >= dateFrom)
      && (!dateTo || purchaseDate <= dateTo)
  }), [purchases, query, statusFilter, showArchived, dateFrom, dateTo])
  const total = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0)
  const filteredVariants = variants.filter((variant) => {
    const text = `${variant.product?.name ?? ''} ${variant.sku} ${variant.size?.name ?? ''} ${variant.color?.name ?? ''}`.toLowerCase()
    const product = variant.product
    const matchesSearch = text.includes(articleSearch.trim().toLowerCase())
    const matchesName = !nameFilter.trim() || (product?.name ?? '').toLowerCase().includes(nameFilter.trim().toLowerCase())
    const matchesBrand = !brandFilter || variantBrands[variant.id] === brandFilter
    return matchesSearch && matchesName && matchesBrand && (!categoryFilter || variantCategories[variant.id] === categoryFilter)
  })

  async function load() {
    try {
      setLoading(true)
      const [nextPurchases, nextSuppliers, nextWarehouses, products, nextCategories, nextBrands] = await Promise.all([
        listPurchases(),
        listSuppliers(),
        listWarehouses(),
        listProducts(),
        listCategories(),
        listBrands(),
      ])
      const variantGroups = await Promise.all(products.map((product) => listVariants(product.id)))
      const nextVariantCategories = Object.fromEntries(variantGroups.flatMap((group, index) => group.map((variant) => [variant.id, products[index].category?.id ?? ''])))
      const nextVariantBrands = Object.fromEntries(variantGroups.flatMap((group, index) => group.map((variant) => [variant.id, products[index].brand?.id ?? ''])))
      const nextVariantReferences = Object.fromEntries(variantGroups.flatMap((group, index) => group.map((variant) => [variant.id, products[index].reference ?? ''])))
      const imageEntries = await Promise.all(products.map(async (product) => [product.id, await listProductImages(product.id)] as const))
      const offerGroups = await Promise.all(variantGroups.flat().map((variant) => listSupplierOffers(variant.id)))
      setPurchases(nextPurchases)
      setSuppliers(nextSuppliers)
      setWarehouses(nextWarehouses)
      setVariants(variantGroups.flat().filter((variant) => variant.active))
      setVariantCategories(nextVariantCategories)
      setVariantBrands(nextVariantBrands)
      setVariantReferences(nextVariantReferences)
      setProductImages(Object.fromEntries(imageEntries))
      setCategories(nextCategories)
      setBrands(nextBrands)
      setOffers(offerGroups.flat())
      setSupplierId((current) => current || nextSuppliers[0]?.id || '')
      setWarehouseId((current) => current || nextWarehouses[0]?.id || '')
    } catch {
      setError('No hemos podido cargar las compras y sus referencias.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function selectPurchase(purchaseId: string) {
    setSelectedPurchaseId(purchaseId)
    try {
      setItems(await listPurchaseItems(purchaseId))
    } catch {
      showFeedback('error', 'No hemos podido cargar las líneas de la compra.')
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const purchase = await createPurchase({ supplierId, warehouseId })
      await load()
      await selectPurchase(purchase.id)
      showFeedback('success', 'Compra creada en estado borrador.')
    } catch {
      setError('No hemos podido crear la compra.')
      showFeedback('error', 'No hemos podido crear la compra.')
    }
  }

  async function addLine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedPurchaseId) return
    try {
      const item = await addPurchaseItem(selectedPurchaseId, {
        variantId: newArticle ? undefined : variantId,
        description: newArticle ? description.trim() : undefined,
        supplierSku: supplierSku.trim() || undefined,
        unitCost: Number(unitCost),
        quantity,
        internalUse: newArticle && newArticleAction === 'internal',
        createProduct: newArticle && newArticleAction === 'create',
      })
      setItems((current) => [...current, item])
      setQuantity(1)
      setVariantId('')
      setArticleSearch('')
      setNameFilter('')
      setBrandFilter('')
      setCategoryFilter('')
      setNewArticle(false)
      setNewArticleAction('internal')
      setDescription('')
      setSupplierSku('')
      setUnitCost('')
      if (newArticle && newArticleAction === 'create') {
        setNewProductName(description.trim())
      }

      showFeedback('success', 'Línea añadida a la compra.')
    } catch {
      showFeedback('error', 'No hemos podido añadir la línea de compra.')
    }
  }

  async function removeLine(itemId: string) {
    if (!selectedPurchaseId || selectedPurchase?.status !== 'DRAFT') return
    try {
      await deletePurchaseItem(selectedPurchaseId, itemId)
      setItems((current) => current.filter((item) => item.id !== itemId))
      showFeedback('success', 'Línea eliminada de la compra.')
    } catch {
      showFeedback('error', 'No hemos podido eliminar la línea de compra.')
    }
  }

  function selectCatalogVariant(variantId: string) {
    setVariantId(variantId)
    const selectedOffer = offers.find((offer) => offer.variant?.id === variantId && offer.supplier?.id === selectedPurchase?.supplier?.id)
    if (selectedOffer) {
      setUnitCost(selectedOffer.unitCost.toString())
      setSupplierSku(selectedOffer.supplierSku)
    }
  }

  async function changeStatus(action: 'order' | 'receive') {
    if (!selectedPurchaseId) return
    try {
      if (action === 'order') await orderPurchase(selectedPurchaseId)
      else await receivePurchase(selectedPurchaseId, receiptQuantities)
      await load()
      await selectPurchase(selectedPurchaseId)
      showFeedback('success', action === 'order' ? 'Compra marcada como pedida.' : 'Mercancía recibida y stock actualizado.')
    } catch {
      showFeedback('error', 'La transición de compra no es válida o ha fallado.')
    }

  }

  function openReceiptEditor() {
    setReceiptQuantities(Object.fromEntries(items.map((item) => [item.id, item.receivedQuantity ?? 0])))
    setReceiving(true)
  }

  async function saveReceipt() {
    if (!selectedPurchaseId) return
    try {
      await receivePurchase(selectedPurchaseId, receiptQuantities)
      setReceiving(false)
      await load()
      await selectPurchase(selectedPurchaseId)
      showFeedback('success', 'Recepción actualizada y stock ajustado.')
    } catch {
      showFeedback('error', 'No hemos podido actualizar la recepción.')
    }

  }

  async function archiveSelectedPurchase() {
    if (!selectedPurchaseId) return
    try {
      await archivePurchase(selectedPurchaseId)
      setSelectedPurchaseId('')
      await load()
      showFeedback('success', 'Compra archivada.')
    } catch {
      showFeedback('error', 'Solo se pueden archivar compras recibidas.')
    }

  }

  async function unarchiveSelectedPurchase() {
    if (!selectedPurchaseId) return
    try {
      await unarchivePurchase(selectedPurchaseId)
      await load()
      await selectPurchase(selectedPurchaseId)
      showFeedback('success', 'Compra desarchivada.')
    } catch {
      showFeedback('error', 'No hemos podido desarchivar la compra.')
    }
  }

  function printSelectedPurchase() {
    window.print()
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Abastecimiento</span>
      <h1>Compras</h1>
      <p className="muted">Gestiona pedidos a proveedores, líneas de compra y recepción de mercancía.</p>
      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="purchase-layout">
        <section className="dashboard-panel purchase-create-panel">
          <div className="panel-heading"><div><span className="eyebrow">Nueva compra</span><h2>Crear documento</h2></div></div>
          <p className="field-help">La compra registra el coste de adquisición. El tratamiento fiscal del IVA se incorporará junto con facturación.</p>
          <form onSubmit={create} className="form-grid">
            <div className="field"><label htmlFor="purchase-supplier">Proveedor</label><select id="purchase-supplier" required value={supplierId} onChange={(event) => setSupplierId(event.target.value)}><option value="">Selecciona proveedor</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></div>
            <div className="field"><label htmlFor="purchase-warehouse">Almacén de destino</label><select id="purchase-warehouse" required value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)}><option value="">Selecciona almacén</option>{warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select></div>
            <button className="button form-field-wide" type="submit" disabled={!supplierId || !warehouseId}>Crear compra</button>
          </form>
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading"><div><span className="eyebrow">Histórico</span><h2>{filteredPurchases.length} compras</h2></div></div>
          <div className="purchase-filters"><input aria-label="Buscar compras" placeholder="Buscar proveedor o almacén" value={query} onChange={(event) => setQuery(event.target.value)} /><select aria-label="Filtrar por estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}><option value="ALL">Todos los estados</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><label className="purchase-date-filter"><span>Desde</span><input aria-label="Fecha desde" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label><label className="purchase-date-filter"><span>Hasta</span><input aria-label="Fecha hasta" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label><label className="purchase-archive-toggle"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Mostrar archivadas</label></div>
          {loading ? <p className="muted">Cargando compras...</p> : filteredPurchases.length ? <div className="purchase-list">{filteredPurchases.map((purchase) => <button className={`purchase-list-row ${purchase.id === selectedPurchaseId ? 'selected' : ''}`} type="button" key={purchase.id} onClick={() => void selectPurchase(purchase.id)}><span><strong>{purchase.supplier?.name ?? 'Proveedor'}</strong><small>#{purchase.id.slice(0, 8)} · {purchase.warehouse?.name} · {new Date(purchase.orderedAt).toLocaleDateString('es-ES')}</small></span><span className={`purchase-status status-${purchase.status.toLowerCase()}`}>{statusLabels[purchase.status]}{purchase.archived ? ' · Archivada' : ''}</span></button>)}</div> : <p className="muted">Todavía no hay compras que mostrar.</p>}
        </section>
      </div>

      {selectedPurchase && <section className="dashboard-panel purchase-detail-panel">
        <div className="panel-heading"><div><span className="eyebrow">Documento seleccionado</span><h2>{selectedPurchase.supplier.name} · #{selectedPurchase.id.slice(0, 8)}</h2><p className="muted">{selectedPurchase.warehouse.name} · {statusLabels[selectedPurchase.status]}</p><small className="purchase-dates">Creada: {new Date(selectedPurchase.orderedAt).toLocaleDateString('es-ES')}{selectedPurchase.receivedAt ? ` · Última recepción: ${new Date(selectedPurchase.receivedAt).toLocaleDateString('es-ES')}` : ''}</small></div><div className="quick-actions"><button className="button secondary" type="button" onClick={printSelectedPurchase}>Imprimir / PDF</button>{selectedPurchase.status === 'DRAFT' && <button className="button" type="button" onClick={() => void changeStatus('order')}>Marcar como pedida</button>}{selectedPurchase.status !== 'DRAFT' && selectedPurchase.status !== 'CANCELLED' && <button className="button" type="button" onClick={openReceiptEditor}>{selectedPurchase.status === 'RECEIVED' ? 'Corregir recepción' : 'Registrar recepción'}</button>}{selectedPurchase.status === 'RECEIVED' && !selectedPurchase.archived && <button className="button secondary" type="button" onClick={() => void archiveSelectedPurchase()}>Archivar</button>}{selectedPurchase.archived && <button className="button secondary" type="button" onClick={() => void unarchiveSelectedPurchase()}>Desarchivar</button>}</div></div>
        <div className="purchase-detail-grid">
          <div><h3>Líneas de compra</h3>{items.length ? <div className="purchase-lines">{items.map((item) => <div className="purchase-line" key={item.id}><span><strong>{item.variant?.sku ?? item.description ?? item.offer?.supplierSku ?? 'Artículo libre'}</strong><small>{item.variant?.product?.name ?? (item.internalUse ? 'Uso interno' : item.createProduct ? 'Nuevo artículo para catálogo' : 'Artículo libre')} · {item.receivedQuantity ?? 0}/{item.quantity} recibidas</small></span><span className="purchase-line-actions"><span>{item.unitCost.toFixed(2)} € · {(item.quantity * item.unitCost).toFixed(2)} €</span>{selectedPurchase.status === 'DRAFT' && <button className="icon-button danger" type="button" aria-label="Eliminar línea" title="Eliminar línea" onClick={() => void removeLine(item.id)}>×</button>}</span></div>)}</div> : <p className="muted">Añade líneas para completar el documento.</p>}</div>
          <div className="purchase-summary"><h3>Resumen</h3><span><b>Proveedor:</b> {selectedPurchase.supplier.name}</span><span><b>Destino:</b> {selectedPurchase.warehouse.name}</span><span><b>Unidades:</b> {items.reduce((sum, item) => sum + item.quantity, 0)}</span><strong>Total de coste: {total.toFixed(2)} €</strong><small>IVA y factura de proveedor se gestionarán en el módulo fiscal.</small></div>
        </div>
        {receiving && <section className="purchase-receipt-editor"><div><h3>Registrar recepción</h3><p className="muted">Indica cuántas unidades has recibido realmente. Puedes corregirlo más adelante.</p></div>{items.map((item) => <label key={item.id}><span>{item.variant?.product?.name ?? item.description ?? 'Artículo'} · Pedidas: {item.quantity}</span><input type="number" min="0" max={item.quantity} value={receiptQuantities[item.id] ?? 0} onChange={(event) => setReceiptQuantities((current) => ({ ...current, [item.id]: Number(event.target.value) }))} /></label>)}<div className="quick-actions"><button className="button" type="button" onClick={() => void saveReceipt()}>Guardar recepción</button><button className="button secondary" type="button" onClick={() => setReceiving(false)}>Cancelar</button></div></section>}
        {selectedPurchase.status === 'DRAFT' && <form className="purchase-add-line" onSubmit={addLine}>
          <h3>Añadir línea</h3>
          <p className="purchase-line-context"><strong>Proveedor:</strong> {selectedPurchase.supplier.name} <span>Las referencias y ofertas se buscarán para este proveedor.</span></p>
          <div className="purchase-line-values"><label className="purchase-new-toggle"><span>¿Nuevo?</span><button className={`toggle-button ${newArticle ? 'active' : ''}`} type="button" aria-label={newArticle ? 'Desactivar nuevo artículo' : 'Activar nuevo artículo'} aria-pressed={newArticle} onClick={() => { setNewArticle((current) => !current); setVariantId(''); setDescription('') }}><span className="toggle-thumb" /></button></label><label><span>Coste unitario (€)</span><input required aria-label="Coste unitario" type="number" min="0" step="0.01" placeholder="0,00" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} /></label><label><span>Cantidad</span><input aria-label="Cantidad" type="number" min="1" value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} /></label></div>
          <hr className="purchase-form-divider" />
          {newArticle ? <><input className="purchase-wide-control" required aria-label="Descripción del artículo nuevo" placeholder="Nombre o descripción del artículo" value={description} onChange={(event) => setDescription(event.target.value)} /><div className="purchase-new-options"><label><input type="radio" name="new-article-action" checked={newArticleAction === 'internal'} onChange={() => setNewArticleAction('internal')} /> Uso interno</label><label><input type="radio" name="new-article-action" checked={newArticleAction === 'create'} onChange={() => setNewArticleAction('create')} /> Crear ficha de producto</label></div></> : <div className="purchase-catalog-search"><input aria-label="Filtrar por nombre" placeholder="Nombre del producto" value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} /><select aria-label="Filtrar por marca" value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}><option value="">Todas las marcas</option>{brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}</select><select aria-label="Filtrar por categoría" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">Todas las categorías</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><input aria-label="Buscar variante" placeholder="SKU, talla o color" value={articleSearch} onChange={(event) => setArticleSearch(event.target.value)} /><div className="purchase-catalog-results" role="listbox" aria-label="Artículos del catálogo">{filteredVariants.length ? filteredVariants.map((variant) => { const images = productImages[variant.product?.id ?? ''] ?? []; const image = images.find((item) => item.colorId === variant.color?.id) ?? images.find((item) => item.primary) ?? images[0]; return <button className={`purchase-catalog-result ${variant.id === variantId ? 'selected' : ''}`} type="button" role="option" aria-selected={variant.id === variantId} key={variant.id} onClick={() => selectCatalogVariant(variant.id)}>{image ? <img src={image.publicUrl} alt="" /> : <span className="purchase-catalog-placeholder" aria-hidden="true" /> }<span className="purchase-catalog-result-main"><strong>{variant.product?.name ?? 'Producto'}</strong><small>SKU: {variant.sku} · Referencia interna: {variantReferences[variant.id] || 'Sin referencia'}</small></span><span className="purchase-catalog-result-details">{variant.size?.name ? `Talla ${variant.size.name}` : 'Sin talla'}{variant.color?.name ? ` · ${variant.color.name}` : ''}</span></button> }) : <p className="purchase-catalog-empty">No hay artículos que coincidan con esos filtros.</p>}</div></div>}
          <label className="purchase-supplier-reference"><span>Referencia del proveedor <small>(opcional)</small></span><input aria-label="Referencia del proveedor" placeholder="Referencia del proveedor" value={supplierSku} onChange={(event) => setSupplierSku(event.target.value)} /></label>
          <button className="button secondary" type="submit" disabled={newArticle ? !description.trim() || !unitCost : !variantId || !unitCost}>Añadir línea</button>
        </form>}
      </section>}
      {newProductName && <div className="feedback-backdrop" role="presentation"><section className="feedback-modal feedback-info" role="dialog" aria-modal="true" aria-labelledby="new-product-title"><span className="eyebrow">Nuevo artículo</span><h2 id="new-product-title">¿Ir a crear el producto «{newProductName}»?</h2><p className="muted">Llevaremos el nombre y la referencia del proveedor para completar su ficha.</p><div className="quick-actions"><button className="button" type="button" onClick={() => navigate('/admin/products', { state: { prefill: { name: newProductName, supplierSku } } })}>Sí, ir a Productos</button><button className="button secondary" type="button" onClick={() => setNewProductName('')}>Ahora no</button></div></section></div>}
    </section>
  )
}
