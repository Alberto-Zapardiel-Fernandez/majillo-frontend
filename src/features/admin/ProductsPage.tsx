import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import {
  createProduct,
  downloadProductImportTemplate,
  listBrands,
  listColors,
  listCategories,
  listProductImages,
  listSizes,
  listProducts,
  importProducts,
  updateProduct,
  updateProductStatus,
  uploadProductImage,
} from '../../lib/api/catalog'
import type { NamedOption, Product, ProductForm, ProductImage } from '../../lib/api/catalog'
import type { ColorOption, SizeOption } from '../../lib/api/catalog'
import { createVariant, getStock, listSuppliers, listVariants, updateVariant } from '../../lib/api/operations'
import { listWarehouses } from '../../lib/api/operations'
import type { Supplier, Warehouse } from '../../lib/api/operations'
import { adjustStock } from '../../lib/api/operations'
import { showFeedback } from '../../components/feedback/FeedbackModal'

type VariantDraft = {
  id?: string
  sizeId: string
  colorId: string
  sku: string
  salePrice: string
  taxRate: string
  supplierId: string
  defaultWarehouseId: string
  stockMinimum: string
  initialStock: string
  imageFile?: File
}

const emptyForm: ProductForm = {
  name: '',
  reference: '',
  description: '',
  costWithoutTax: undefined,
  basePrice: undefined,
  taxRate: 21,
  minimumStock: 0,
  notes: '',
  defaultWarehouseId: '',
}

function ProductPlaceholder() {
  return <img className="product-placeholder" src="/product-placeholder.svg" alt="Producto sin imagen" />
}

function numberOrUndefined(value: string) {
  return value === '' ? undefined : Number(value)
}

function emptyVariant(defaultWarehouseId = '', colorId = ''): VariantDraft {
  return {
    sizeId: '',
    colorId,
    sku: '',
    salePrice: '',
    taxRate: '21',
    supplierId: '',
    defaultWarehouseId,
    stockMinimum: '0',
    initialStock: '0',
  }
}

export function ProductsPage() {
  const location = useLocation()
  const [products, setProducts] = useState<Product[]>([])
  const [images, setImages] = useState<Record<string, ProductImage[]>>({})
  const [categories, setCategories] = useState<NamedOption[]>([])
  const [brands, setBrands] = useState<NamedOption[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [sizes, setSizes] = useState<SizeOption[]>([])
  const [colors, setColors] = useState<ColorOption[]>([])
  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>([emptyVariant()])
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [detailVariants, setDetailVariants] = useState<Awaited<ReturnType<typeof listVariants>>>([])
  const [detailStock, setDetailStock] = useState<Record<string, number | null>>({})
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const editorRef = useRef<HTMLDetailsElement>(null)
  const managementRef = useRef<HTMLDetailsElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const state = location.state as { prefill?: { name?: string; supplierSku?: string } } | null
    if (!state?.prefill) return
    setForm((current) => ({ ...current, name: state.prefill?.name ?? '', reference: state.prefill?.supplierSku ?? '' }))
    setEditingId(null)
    if (editorRef.current) editorRef.current.open = true
  }, [location.state])

  function sortVariantDrafts(drafts: VariantDraft[]) {
    return [...drafts].sort((left, right) => {
      const leftColor = colors.find((color) => color.id === left.colorId)?.name ?? ''
      const rightColor = colors.find((color) => color.id === right.colorId)?.name ?? ''
      if (!leftColor && rightColor) return 1
      if (leftColor && !rightColor) return -1
      const colorOrder = leftColor.localeCompare(rightColor, 'es', { numeric: true, sensitivity: 'base' })
      if (colorOrder !== 0) return colorOrder
      const leftSize = sizes.find((size) => size.id === left.sizeId)?.name ?? ''
      const rightSize = sizes.find((size) => size.id === right.sizeId)?.name ?? ''
      return leftSize.localeCompare(rightSize, 'es', { numeric: true, sensitivity: 'base' })
    })
  }

  const sortedDetailVariants = useMemo(
    () => [...detailVariants].sort((left, right) => {
      const leftColorName = left.color?.name ?? ''
      const rightColorName = right.color?.name ?? ''
      if (!leftColorName && rightColorName) return 1
      if (leftColorName && !rightColorName) return -1
      const colorOrder = leftColorName.localeCompare(rightColorName, 'es', { numeric: true, sensitivity: 'base' })
      if (colorOrder !== 0) return colorOrder
      return (left.size?.name ?? '').localeCompare(right.size?.name ?? '', 'es', { numeric: true, sensitivity: 'base' })
    }),
    [detailVariants],
  )
  const sortedDraftEntries = useMemo(
    () => variantDrafts.map((variant, index) => ({ variant, index })).sort((left, right) => {
      const leftColor = colors.find((color) => color.id === left.variant.colorId)?.name ?? ''
      const rightColor = colors.find((color) => color.id === right.variant.colorId)?.name ?? ''
      if (!leftColor && rightColor) return 1
      if (leftColor && !rightColor) return -1
      const colorOrder = leftColor.localeCompare(rightColor, 'es', { numeric: true, sensitivity: 'base' })
      if (colorOrder !== 0) return colorOrder
      const leftSize = sizes.find((size) => size.id === left.variant.sizeId)?.name ?? ''
      const rightSize = sizes.find((size) => size.id === right.variant.sizeId)?.name ?? ''
      return leftSize.localeCompare(rightSize, 'es', { numeric: true, sensitivity: 'base' })
    }),
    [colors, sizes, variantDrafts],
  )

  async function load() {
    try {
      const [nextProducts, nextCategories, nextBrands, nextSuppliers, nextWarehouses, nextSizes, nextColors] = await Promise.all([
        listProducts(),
        listCategories(),
        listBrands(),
        listSuppliers(),
        listWarehouses(),
        listSizes(),
        listColors(),
      ])
      const imageEntries = await Promise.all(
        nextProducts.map(async (product) => [product.id, await listProductImages(product.id)] as const),
      )
      setProducts(nextProducts)
      setImages(Object.fromEntries(imageEntries))
      setCategories(nextCategories)
      setBrands(nextBrands)
      setSuppliers(nextSuppliers)
      setWarehouses(nextWarehouses)
      setSizes(nextSizes)
      setColors(nextColors)
      setForm((current) =>
        current.defaultWarehouseId || editingId
          ? current
          : { ...current, defaultWarehouseId: nextWarehouses[0]?.id ?? '' },
      )
    } catch {
      setError('No hemos podido cargar los productos y sus filtros.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const minimum = minPrice === '' ? undefined : Number(minPrice)
    const maximum = maxPrice === '' ? undefined : Number(maxPrice)
    return products.filter((product) => {
      const searchable = `${product.name} ${product.reference ?? ''}`.toLowerCase()
      const price = product.basePrice ?? 0
      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (!categoryFilter || product.category?.id === categoryFilter) &&
        (!brandFilter || product.brand?.id === brandFilter) &&
        (statusFilter === 'all' || (statusFilter === 'active' ? product.active : !product.active)) &&
        (minimum === undefined || price >= minimum) &&
        (maximum === undefined || price <= maximum)
      )
    })
  }, [products, query, categoryFilter, brandFilter, statusFilter, minPrice, maxPrice])

  function setField<K extends keyof ProductForm>(field: K, value: ProductForm[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function editProduct(product: Product) {
    setEditingId(product.id)
    setForm({
      name: product.name,
      reference: product.reference ?? '',
      description: product.description ?? '',
      categoryId: product.category?.id,
      brandId: product.brand?.id,
      supplierId: product.supplier?.id,
      defaultWarehouseId: product.defaultWarehouse?.id ?? '',
      costWithoutTax: product.costWithoutTax,
      basePrice: product.basePrice,
      taxRate: product.taxRate,
      minimumStock: product.minimumStock,
      notes: product.notes ?? '',
    })
    void loadVariants(product.id).then((loaded) => {
      const activeVariants = loaded.filter((variant) => variant.active)
      setVariantDrafts(
        activeVariants.length
          ? sortVariantDrafts(activeVariants.map((variant) => ({
              id: variant.id,
              sizeId: variant.size?.id ?? '',
              colorId: variant.color?.id ?? '',
              sku: variant.sku,
              salePrice: variant.salePrice?.toString() ?? '',
              taxRate: variant.taxRate?.toString() ?? '21',
              supplierId: variant.supplier?.id ?? '',
              defaultWarehouseId: variant.defaultWarehouse?.id ?? product.defaultWarehouse?.id ?? '',
              stockMinimum: variant.stockMinimum?.toString() ?? '0',
              initialStock: '0',
            })))
          : [emptyVariant(product.defaultWarehouse?.id ?? '')],
      )
    })
    if (editorRef.current) editorRef.current.open = true
    if (managementRef.current) managementRef.current.open = false
    requestAnimationFrame(() => {
      nameInputRef.current?.focus()
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function openProductDetail(product: Product) {
    setSelectedProduct(product)
    setDetailStock({})
    void listVariants(product.id).then((variants) => setDetailVariants(variants.filter((variant) => variant.active)))
  }

  useEffect(() => {
    let active = true
    if (!selectedProduct || detailVariants.length === 0) {
      setDetailStock({})
      return () => {
        active = false
      }
    }
    void Promise.all(detailVariants.map(async (variant) => {
      if (!variant.defaultWarehouse?.id) {
        return [variant.id, null] as const
      }
      try {
        const stock = await getStock(variant.defaultWarehouse.id, variant.id)
        return [variant.id, stock.quantity] as const
      } catch {
        return [variant.id, null] as const
      }
    })).then((entries) => {
      if (active) {
        setDetailStock(Object.fromEntries(entries))
      }
    })
    return () => {
      active = false
    }
  }, [detailVariants, selectedProduct])

  async function loadVariants(productId: string) {
    try {
      const loaded = await listVariants(productId)
      return loaded
    } catch {
      setError('No hemos podido cargar las variantes del producto.')
      return []
    }
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
    setVariantDrafts([emptyVariant(warehouses[0]?.id ?? '')])
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      if (variantDrafts.length === 0 || variantDrafts.some((variant) => !variant.sku.trim() || (!variant.sizeId && !variant.colorId))) {
        setError('Añade al menos una variante con SKU y talla o color.')
        showFeedback('error', 'Cada variante necesita un SKU y una talla o color.')
        return
      }
      const saved = editingId ? await updateProduct(editingId, form) : await createProduct(form)
      const uploadedImageKeys = new Set<string>()
      await Promise.all(
        variantDrafts.map((variant) => {
          const input = {
            productId: saved.id,
            sizeId: variant.sizeId || undefined,
            colorId: variant.colorId || undefined,
            sku: variant.sku.trim(),
            salePrice: numberOrUndefined(variant.salePrice),
            taxRate: numberOrUndefined(variant.taxRate),
            supplierId: variant.supplierId || undefined,
            defaultWarehouseId: variant.defaultWarehouseId || form.defaultWarehouseId,
            stockMinimum: Number(variant.stockMinimum || 0),
          }
          const saveVariant = variant.id ? updateVariant(variant.id, input) : createVariant(input)
          return saveVariant.then(async (savedVariant) => {
            const initialStock = Number(variant.initialStock || 0)
            if (initialStock > 0 && input.defaultWarehouseId) {
              await adjustStock({
                warehouseId: input.defaultWarehouseId ?? form.defaultWarehouseId,
                variantId: savedVariant.id,
                delta: initialStock,
                reason: variant.id ? 'PRODUCT_STOCK_ADJUSTMENT' : 'INITIAL_PRODUCT_STOCK',
              })
            }
            const imageKey = variant.colorId || `variant:${savedVariant.id}`
            if (variant.imageFile && !uploadedImageKeys.has(imageKey)) {
              uploadedImageKeys.add(imageKey)
              await uploadProductImage(
                saved.id,
                variant.imageFile,
                `Imagen de ${variant.colorId ? colors.find((color) => color.id === variant.colorId)?.name ?? 'color' : variant.sku}`,
                variant.colorId || undefined,
              )
            }
            return savedVariant
          })
        }),
      )
      resetForm()
      await load()
      showFeedback('success', editingId ? 'Producto y variantes editados correctamente.' : 'Producto y variantes creados correctamente.')
    } catch {
      setError('No hemos podido guardar el producto. Revisa los datos introducidos.')
      showFeedback('error', 'No hemos podido guardar el producto. Revisa los datos introducidos.')
    } finally {
      setSaving(false)
    }

  }

  async function handleImport() {
    if (!importFile) return
    try {
      const result = await importProducts(importFile)
      setImportFile(null)
      setError(`Importación completada: ${result.imported} productos creados.`)
      await load()
    } catch {
      setError('No se pudo importar el Excel. Revisa las columnas y que las categorías, proveedores y almacenes existan.')
      showFeedback('error', 'No se pudo importar el Excel.')
    }

  }

  async function handleTemplateDownload() {
    try {
      await downloadProductImportTemplate()
    } catch {
      setError('No se pudo descargar la plantilla de Excel.')
      showFeedback('error', 'No se pudo descargar la plantilla de Excel.')
    }
  }

  async function toggleStatus(product: Product) {
    try {
      await updateProductStatus(product.id, !product.active)
      await load()
    } catch {
      setError('No hemos podido cambiar el estado del producto.')
      showFeedback('error', 'No hemos podido cambiar el estado del producto.')
    }
  }

  async function removeVariant(variant: VariantDraft, index: number) {
    if (!variant.id) {
      setVariantDrafts((current) => current.filter((_, itemIndex) => itemIndex !== index))
      return
    }
    if (!editingId) return
    try {
      await updateVariant(variant.id, {
        productId: editingId,
        sizeId: variant.sizeId || undefined,
        colorId: variant.colorId || undefined,
        sku: variant.sku.trim(),
        salePrice: numberOrUndefined(variant.salePrice),
        taxRate: numberOrUndefined(variant.taxRate),
        supplierId: variant.supplierId || undefined,
        defaultWarehouseId: variant.defaultWarehouseId || form.defaultWarehouseId || undefined,
        stockMinimum: Number(variant.stockMinimum || 0),
        active: false,
      })
      setVariantDrafts((current) => current.filter((_, itemIndex) => itemIndex !== index))
      showFeedback('success', 'La variante se ha desactivado correctamente.')
    } catch {
      showFeedback('error', 'No se ha podido desactivar la variante.')
    }
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Gestión de productos</span>
      <h1>Productos</h1>
      <p className="muted">Administra fichas, precios, clasificación, imágenes y disponibilidad.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}

      <details ref={editorRef} className="dashboard-panel product-editor">
        <summary className="panel-summary">{editingId ? 'Modificar producto' : 'Dar de alta un producto'}</summary>
        <div className="panel-heading">
          <div><span className="eyebrow">{editingId ? 'Edición' : 'Alta'}</span><h2>{editingId ? 'Modificar producto' : 'Nuevo producto'}</h2></div>
          {editingId && <button className="button secondary" type="button" onClick={resetForm}>Cancelar edición</button>}
        </div>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field"><label htmlFor="product-name">Nombre *</label><input ref={nameInputRef} id="product-name" required value={form.name} onChange={(event) => setField('name', event.target.value)} /></div>
          <div className="field"><label htmlFor="product-reference">Referencia interna</label><input id="product-reference" value={form.reference} onChange={(event) => setField('reference', event.target.value)} /></div>
          <div className="field"><label htmlFor="product-category">Tipo de prenda / categoría</label><select id="product-category" value={form.categoryId ?? ''} onChange={(event) => setField('categoryId', event.target.value || undefined)}><option value="">Sin categoría</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="product-brand">Marca / empresa</label><select id="product-brand" value={form.brandId ?? ''} onChange={(event) => setField('brandId', event.target.value || undefined)}><option value="">Sin marca</option>{brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="product-warehouse">Almacén inicial *</label><select id="product-warehouse" required value={form.defaultWarehouseId} onChange={(event) => setField('defaultWarehouseId', event.target.value)}><option value="">Selecciona primero un almacén</option>{warehouses.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}</select></div>
          <div className="field compact-textarea"><label htmlFor="product-notes">Notas internas</label><textarea id="product-notes" rows={2} value={form.notes} onChange={(event) => setField('notes', event.target.value)} /></div>
          <div className="field form-field-wide compact-textarea"><label htmlFor="product-description">Descripción</label><textarea id="product-description" rows={2} value={form.description} onChange={(event) => setField('description', event.target.value)} /></div>
          <div className="form-field-wide product-variants">
            <div className="panel-heading"><div><span className="eyebrow">Combinaciones vendibles</span><h2>Variantes</h2></div><span className="field-help">La talla y el color cambian la variante; el proveedor solo es informativo.</span></div>
            {sortedDraftEntries.map(({ variant, index }, sortedIndex) => {
              const colorName = colors.find((color) => color.id === variant.colorId)?.name ?? 'Sin color'
              const previousColorName = sortedDraftEntries[sortedIndex - 1]
                ? colors.find((color) => color.id === sortedDraftEntries[sortedIndex - 1].variant.colorId)?.name ?? 'Sin color'
                : null
              return <Fragment key={variant.id ?? `new-${index}`}>
                {colorName !== previousColorName && <div className="variant-color-heading"><span>Color</span><strong>{colorName}</strong></div>}
                <div className="variant-grid-row">
                <label className="variant-cell"><span>Talla</span><select aria-label={`Talla de variante ${index + 1}`} value={variant.sizeId} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, sizeId: event.target.value } : item))}><option value="">Seleccionar</option>{sizes.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
                <label className="variant-cell"><span>Color</span><select aria-label={`Color de variante ${index + 1}`} value={variant.colorId} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, colorId: event.target.value } : item))}><option value="">Seleccionar</option>{colors.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
                <label className="variant-cell"><span>SKU *</span><input aria-label={`SKU de variante ${index + 1}`} required placeholder="SKU" value={variant.sku} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, sku: event.target.value } : item))} /></label>
                <label className="variant-cell"><span>Precio (€)</span><input aria-label={`Precio de variante ${index + 1}`} type="number" min="0" step="0.01" placeholder="Precio" value={variant.salePrice} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, salePrice: event.target.value } : item))} /></label>
                <label className="variant-cell"><span>IVA (%)</span><input aria-label={`IVA de variante ${index + 1}`} type="number" min="0" max="100" step="0.01" value={variant.taxRate} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, taxRate: event.target.value } : item))} /></label>
                <label className="variant-cell"><span>Proveedor informativo</span><select aria-label={`Proveedor de variante ${index + 1}`} value={variant.supplierId} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, supplierId: event.target.value } : item))}><option value="">Sin asignar</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label className="variant-cell"><span>Almacén</span><select aria-label={`Almacén de variante ${index + 1}`} required value={variant.defaultWarehouseId || form.defaultWarehouseId} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, defaultWarehouseId: event.target.value } : item))}><option value="">Seleccionar</option>{warehouses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label className="variant-cell"><span>{variant.id ? 'Añadir stock' : 'Stock inicial'}</span><input aria-label={`${variant.id ? 'Añadir stock' : 'Stock inicial'} de variante ${index + 1}`} type="number" min="0" value={variant.initialStock} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, initialStock: event.target.value } : item))} /></label>
                <label className="variant-cell"><span>Stock mínimo</span><input aria-label={`Stock mínimo de variante ${index + 1}`} type="number" min="0" value={variant.stockMinimum} onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, stockMinimum: event.target.value } : item))} /></label>
                <label className="variant-cell variant-image-cell"><span>Imagen de esta variante</span><input aria-label={`Imagen de variante ${index + 1}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setVariantDrafts((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, imageFile: event.target.files?.[0] } : item))} /><small>Se reutiliza por color</small></label>
                <button className="button danger-button variant-remove" type="button" disabled={variantDrafts.length === 1 && !variant.id} onClick={() => void removeVariant(variant, index)}>{variant.id ? 'Desactivar' : 'Quitar'}</button>
                </div>
                {colorName !== (sortedDraftEntries[sortedIndex + 1] ? colors.find((color) => color.id === sortedDraftEntries[sortedIndex + 1].variant.colorId)?.name ?? 'Sin color' : null) && (
                  <button className="button secondary variant-add-color" type="button" onClick={() => setVariantDrafts((current) => sortVariantDrafts([...current, emptyVariant(form.defaultWarehouseId, variant.colorId)]))}>
                    Añadir variante a {colorName}
                  </button>
                )}
              </Fragment>
            })}
            <button className="button secondary" type="button" onClick={() => setVariantDrafts((current) => sortVariantDrafts([...current, emptyVariant(form.defaultWarehouseId)]))}>Añadir variante</button>
          </div>
          <div className="form-actions form-field-wide"><button className="button" type="submit" disabled={saving}>{saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear producto'}</button></div>
        </form>
      </details>

      <details ref={managementRef} className="dashboard-panel product-management">
        <summary className="panel-summary">Buscar y filtrar productos</summary>
        <div className="panel-heading"><div><span className="eyebrow">Consulta y filtros</span><h2>{filteredProducts.length} de {products.length} productos</h2></div></div>
        <form className="filters-grid" onSubmit={(event) => { event.preventDefault(); setQuery(query.trim()) }}>
          <div className="field product-search-field">
            <label htmlFor="product-search">Buscar</label>
            <input id="product-search" placeholder="Nombre o referencia" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="field"><label htmlFor="filter-category">Categoría</label><select id="filter-category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">Todas</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="filter-brand">Marca</label><select id="filter-brand" value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}><option value="">Todas</option>{brands.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="field"><label htmlFor="filter-status">Estado</label><select id="filter-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="active">Activos</option><option value="inactive">Inactivos</option><option value="all">Todos</option></select></div>
          <div className="field"><label htmlFor="filter-min">Precio desde</label><input id="filter-min" type="number" min="0" step="0.01" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /></div>
          <div className="field"><label htmlFor="filter-max">Precio hasta</label><input id="filter-max" type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></div>
          <div className="filter-actions"><button className="button" type="submit">Buscar</button></div>
        </form>
        {loading ? <p className="muted">Cargando productos...</p> : filteredProducts.length === 0 ? <p className="muted">No hay productos que coincidan con los filtros.</p> : (
          <div className="product-management-grid">{filteredProducts.map((product) => {
            const image = images[product.id]?.find((item) => item.primary) ?? images[product.id]?.[0]
            return <article className="managed-product-card product-card-clickable" key={product.id} role="button" tabIndex={0} onClick={() => openProductDetail(product)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') openProductDetail(product) }}>
              {image ? <img src={image.publicUrl} alt={image.altText ?? product.name} /> : <ProductPlaceholder />}
              <div className="managed-product-content">
                <div className="managed-product-heading"><div><strong>{product.name}</strong><span>{product.reference || 'Sin referencia'}</span></div><span className={`status ${product.active ? 'status-confirmed' : 'status-cancelled'}`}>{product.active ? 'Activo' : 'Inactivo'}</span></div>
                <span className="muted">{product.category?.name ?? 'Sin categoría'} · {product.brand?.name ?? 'Sin marca'}</span>
                <strong>{product.basePrice === undefined ? 'Precio pendiente' : `${product.basePrice.toFixed(2)} €`}</strong>
                <div className="product-card-actions"><button className="button secondary" type="button" onClick={(event) => { event.stopPropagation(); editProduct(product) }}>Editar</button><button className="button secondary" type="button" onClick={(event) => { event.stopPropagation(); void toggleStatus(product) }}>{product.active ? 'Desactivar' : 'Activar'}</button></div>
              </div>
            </article>
          })}</div>
        )}
      </details>

      <details className="dashboard-panel product-import">
        <summary className="panel-summary">Importar productos desde Excel</summary>
        <p className="muted">Usa la plantilla con estas columnas: <code>name</code>, <code>defaultWarehouse</code>, <code>reference</code>, <code>description</code>, <code>category</code>, <code>brand</code>, <code>supplier</code>, <code>costWithoutTax</code>, <code>basePrice</code>, <code>taxRate</code>, <code>minimumStock</code>, <code>notes</code>.</p>
        <div className="import-actions"><button className="button secondary" type="button" onClick={() => void handleTemplateDownload()}>Descargar plantilla</button><input type="file" accept=".xlsx" onChange={(event) => setImportFile(event.target.files?.[0] ?? null)} /><button className="button secondary" type="button" disabled={!importFile} onClick={() => void handleImport()}>Importar Excel</button></div>
      </details>
      {selectedProduct && (
        <div className="product-detail-backdrop" role="presentation" onClick={() => setSelectedProduct(null)}>
          <section className="product-detail-modal" role="dialog" aria-modal="true" aria-labelledby="product-detail-title" onClick={(event) => event.stopPropagation()}>
            <div>
              <div className="product-detail-summary">
                <div>
                  <span className="eyebrow">Detalle del producto</span>
                  <h2 id="product-detail-title">{selectedProduct.name}</h2>
                  <p className="muted">{selectedProduct.reference || 'Sin referencia'}</p>
                  {selectedProduct.description && selectedProduct.description.trim() !== selectedProduct.name.trim() && <p>{selectedProduct.description}</p>}
                </div>
                <p><strong>Categoría:</strong> {selectedProduct.category?.name ?? 'Sin categoría'}<br /><strong>Marca:</strong> {selectedProduct.brand?.name ?? 'Sin marca'}</p>
              </div>
              <div className="product-detail-variants"><h3>Variantes por color</h3>{sortedDetailVariants.length === 0 ? <p className="muted">No hay variantes registradas.</p> : sortedDetailVariants.map((variant, index) => {
                const variantImages = images[selectedProduct.id]?.filter((image) => image.colorId === variant.color?.id)
                const colorName = variant.color?.name ?? 'Sin color'
                const previousColorName = index > 0 ? sortedDetailVariants[index - 1].color?.name ?? 'Sin color' : null
                return <Fragment key={variant.id}>
                  {colorName !== previousColorName && <div className="product-detail-color-heading"><span>Color</span><strong>{colorName}</strong></div>}
                  <article className="product-detail-variant">
                  {variantImages?.[0] ? <img src={variantImages[0].publicUrl} alt={variantImages[0].altText ?? variant.sku} /> : <ProductPlaceholder />}
                  <div className="product-detail-variant-info">
                    <strong>SKU: {variant.sku}</strong>
                    <span><b>Talla:</b> {variant.size?.name ?? 'Talla única'} · <b>Color:</b> {variant.color?.name ?? 'Color estándar'}</span>
                    <span><b>Precio:</b> {variant.salePrice === undefined ? 'Pendiente' : `${variant.salePrice.toFixed(2)} €`}</span>
                    <span><b>Stock real:</b> {detailStock[variant.id] === null ? 'No disponible' : detailStock[variant.id] ?? 'Cargando...'} · <b>Stock mínimo:</b> {variant.stockMinimum}</span>
                    <span><b>Almacén:</b> {variant.defaultWarehouse?.name ?? 'Sin almacén'} · <b>Proveedor:</b> {variant.supplier?.name ?? 'Sin asignar'}</span>
                  </div>
                  </article>
                </Fragment>
              })}</div>
              <div className="product-detail-actions"><button className="button" type="button" onClick={() => { setSelectedProduct(null); editProduct(selectedProduct) }}>Editar producto</button><button className="button secondary" type="button" onClick={() => setSelectedProduct(null)}>Cerrar</button></div>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
